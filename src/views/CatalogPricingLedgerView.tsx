import {
  CheckCircle2,
  Download,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  AUTOMATION_CAPABILITIES,
  BRAND_ASSETS,
  formatBdt,
  FUTURE_WORKBENCHES,
  MONTHLY_PLANS,
  OPTIONAL_ADDONS,
  OWNER_APPROVAL_GATES,
  PRICING_DISCLAIMER,
  SCOPE_EXCLUSIONS,
  WORKSPACE_CAPABILITIES,
} from '../domain/catalog';
import { computeEffectiveEntitlements } from '../domain/entitlements';
import { computeBdtInvoice, computeLedgerSummary } from '../domain/ledger';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

export function CatalogPricingLedgerView() {
  const settings = useWorkspaceStore((s) => s.settings);
  const ledger = useWorkspaceStore((s) => s.ledger);
  const setActivePlan = useWorkspaceStore((s) => s.setActivePlan);
  const updateAddOnQuantity = useWorkspaceStore((s) => s.updateAddOnQuantity);
  const updateRoutingSettings = useWorkspaceStore((s) => s.updateRoutingSettings);
  const exportAllWorkspaceJson = useWorkspaceStore((s) => s.exportAllWorkspaceJson);
  const eraseWorkspaceData = useWorkspaceStore((s) => s.eraseWorkspaceData);

  const [section, setSection] = useState<'pricing' | 'ledger' | 'scope' | 'privacy'>('pricing');
  const [confirmErase, setConfirmErase] = useState<'none' | 'notes_and_voice' | 'full_reset'>('none');
  const [notice, setNotice] = useState('');

  const entitlements = computeEffectiveEntitlements(
    settings.activePlanId,
    settings.activeAddOns,
  );
  const invoice = computeBdtInvoice(entitlements.launchMonthlyBdt);
  const ledgerSummary = computeLedgerSummary(ledger);

  const handleExportJson = () => {
    const json = exportAllWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hamoodi-si-pdpa-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Exported complete workspace data bundle (PDPA 2026 JSON).');
  };

  const handleConfirmErase = async () => {
    if (confirmErase === 'none') return;
    const scope = confirmErase;
    await eraseWorkspaceData(scope);
    setConfirmErase('none');
    setNotice(
      scope === 'notes_and_voice'
        ? 'Erased all Synthetic ঘিলু notes and voice transcripts (Right to Erasure).'
        : 'Completed full workspace reset to deterministic v3.0 seed baseline.',
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[11px] text-amber-300">
            OFFICIAL CATALOG v3.0 · BDT PRICING REVIEW v3.0 · W11 LEDGER · W12 PDPA 2026
          </p>
          <h1 className="text-xl font-bold text-slate-100">
            Plans, Double-Entry Ledger & Scope Governance
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Catalog and governance tabs"
          className="inline-flex flex-wrap lg:flex-nowrap rounded-lg border border-slate-800 bg-[#050d18] p-1 text-xs shrink-0"
        >
          {(
            [
              { id: 'pricing', label: 'BDT Pricing v3.0' },
              { id: 'ledger', label: 'Ledger (W11)' },
              { id: 'scope', label: 'Scope & T01–T17' },
              { id: 'privacy', label: 'PDPA & Gates (W12)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              onClick={() => setSection(tab.id)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                section === tab.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <p role="status" className="text-xs text-emerald-300">
          {notice}
        </p>
      )}

      {/* SECTION 1: BDT PRICING v3.0 & LIVE ENTITLEMENT SIMULATOR */}
      {section === 'pricing' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-amber-500/35 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
            {PRICING_DISCLAIMER}
          </div>

          {/* 5 Monthly Plans */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {MONTHLY_PLANS.map((plan) => {
              const isSelected = settings.activePlanId === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    isSelected
                      ? 'border-amber-400 bg-[#0c1b30]'
                      : 'border-slate-800/90 bg-[#081324]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="text-sm font-bold text-slate-100">{plan.name}</h2>
                      {isSelected && (
                        <span className="font-mono text-[10px] uppercase text-emerald-400">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{plan.audience}</p>

                    <div className="mt-3 font-mono tabular-nums">
                      <div className="text-xl font-bold text-amber-300">
                        {formatBdt(plan.launchBdt)}
                        <span className="text-xs font-normal text-slate-400">/mo</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Regular <span className="line-through">{formatBdt(plan.regularBdt)}</span>{' '}
                        · 1/3 launch
                      </div>
                    </div>

                    <dl className="mt-3 space-y-1 border-t border-slate-800/80 pt-3 font-mono text-[11px] tabular-nums text-slate-300">
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Seats</dt>
                        <dd>{plan.seats}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Replies</dt>
                        <dd>{plan.quotas.standardReplies}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Voice min</dt>
                        <dd>{plan.quotas.voiceMinutes}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Content cr</dt>
                        <dd>{plan.quotas.contentCredits}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Auto steps</dt>
                        <dd>{plan.quotas.automationSteps}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-400">Active flows</dt>
                        <dd>{plan.quotas.activeFlows}</dd>
                      </div>
                    </dl>
                  </div>

                  <button
                    type="button"
                    aria-label={`Activate ${plan.name}`}
                    onClick={() => {
                      void setActivePlan(plan.id);
                      setNotice(
                        `Activated ${plan.name} (${formatBdt(plan.launchBdt)}/mo indicative) — agent entitlements updated live.`,
                      );
                    }}
                    className={`mt-4 w-full rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {isSelected ? 'Selected Plan' : 'Activate Plan'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* 6 Optional Add-Ons + Mushak 6.3 ITES 5% VAT Summary */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 rounded-xl border border-slate-800/90 bg-[#081324] p-5">
              <h2 className="text-sm font-semibold text-slate-100">
                06 Optional Add-On Packs (Launch at One-Third)
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">Add-On</th>
                      <th className="py-2 pr-3">Allowance</th>
                      <th className="py-2 pr-3 text-right">Regular</th>
                      <th className="py-2 pr-3 text-right">Launch</th>
                      <th className="py-2 text-right">Qty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {OPTIONAL_ADDONS.map((addon) => {
                      const qty = settings.activeAddOns[addon.id] ?? 0;
                      return (
                        <tr key={addon.id}>
                          <td className="py-2.5 pr-3 font-medium text-slate-100">
                            {addon.name}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-400">
                            {addon.unitDescription}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-500">
                            {formatBdt(addon.regularBdt)}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-amber-300">
                            {addon.sellable ? formatBdt(addon.launchBdt) : addon.statusNote}
                          </td>
                          <td className="py-2.5 text-right">
                            {addon.sellable ? (
                              <div className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                                <button
                                  type="button"
                                  aria-label={`Remove ${addon.name}`}
                                  onClick={() => void updateAddOnQuantity(addon.id, -1)}
                                  className="rounded border border-slate-700 p-1 text-slate-300 hover:border-amber-400"
                                >
                                  <Minus className="h-3 w-3" aria-hidden="true" />
                                </button>
                                <span className="w-5 text-center text-slate-100">{qty}</span>
                                <button
                                  type="button"
                                  aria-label={`Add ${addon.name}`}
                                  onClick={() => void updateAddOnQuantity(addon.id, 1)}
                                  className="rounded border border-slate-700 p-1 text-slate-300 hover:border-amber-400"
                                >
                                  <Plus className="h-3 w-3" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <span className="font-mono text-[11px] text-slate-500">
                                Not for sale
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-100">
                Indicative BDT Summary (Mushak 6.3)
              </h2>
              <dl className="space-y-2 text-xs font-mono tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Active Plan</dt>
                  <dd className="text-slate-100">{entitlements.planName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Regular Subtotal</dt>
                  <dd className="text-slate-500 line-through">
                    {formatBdt(entitlements.regularMonthlyBdt)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Launch Subtotal (1/3)</dt>
                  <dd className="text-slate-100">{formatBdt(invoice.subtotalBdt)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">BD ITES VAT ({invoice.itesVatPercent}%)</dt>
                  <dd className="text-slate-200">{formatBdt(invoice.itesVatBdt)}</dd>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-bold text-amber-300">
                  <dt>Indicative Monthly Total</dt>
                  <dd>{formatBdt(invoice.totalPayableBdt)}</dd>
                </div>
              </dl>

              <div className="border-t border-slate-800 pt-3 space-y-2 text-xs">
                <p className="font-semibold text-slate-200">Live Quota Utilization</p>
                <div className="space-y-1.5 font-mono text-[11px] tabular-nums text-slate-300">
                  <div className="flex justify-between">
                    <span>Standard Replies</span>
                    <span>
                      {settings.usage.standardRepliesUsed}/{entitlements.limits.standardReplies}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Voice Minutes</span>
                    <span>
                      {settings.usage.voiceMinutesUsed}/{entitlements.limits.voiceMinutes}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Content Credits</span>
                    <span>
                      {settings.usage.contentCreditsUsed}/{entitlements.limits.contentCredits}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Automation Steps</span>
                    <span>
                      {settings.usage.automationStepsUsed}/{entitlements.limits.automationSteps}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DOUBLE-ENTRY CREDIT LEDGER (W11) */}
      {section === 'ledger' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
              <p className="text-xs text-slate-400">Total Settled Credits</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-100">
                {ledgerSummary.totalSettled}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
              <p className="text-xs text-slate-400">Active Pre-Flight Holds</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-300">
                {ledgerSummary.activeHolds}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
              <p className="text-xs text-slate-400">Released on Abort/Reject</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-400">
                {ledgerSummary.totalReleased}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
              <p className="text-xs text-slate-400">Bangla Pivot Tokens Saved</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-300">
                {ledgerSummary.totalTokensSaved}
              </p>
            </div>
          </div>

          {/* Runaway Circuit Breaker Control */}
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Runaway Circuit Breaker Cap
              </h2>
              <p className="text-xs text-slate-400">
                Blocks any single agent or multi-step run estimated above this credit ceiling.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="circuit-breaker-input" className="sr-only">
                Max credits per run
              </label>
              <input
                id="circuit-breaker-input"
                type="number"
                min={2}
                max={100}
                value={settings.maxCreditsPerRun}
                onChange={(e) =>
                  void updateRoutingSettings({
                    maxCreditsPerRun: Math.max(2, Number(e.target.value) || 15),
                  })
                }
                className="w-24 rounded-md border border-slate-700 bg-[#050d18] px-3 py-1.5 font-mono text-xs tabular-nums text-amber-300 focus:border-amber-400 focus:outline-none"
              />
              <span className="font-mono text-xs text-slate-400">credits / run</span>
            </div>
          </div>

          {/* Double-Entry Ledger Table */}
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5">
            <h2 className="text-sm font-semibold text-slate-100">
              Immutable Double-Entry Ledger Postings (HOLD · SETTLE · RELEASE)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Agent</th>
                    <th className="py-2 pr-3">Summary</th>
                    <th className="py-2 pr-3 text-right">Credits</th>
                    <th className="py-2 text-right">Tokens Saved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {ledger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-900/40">
                      <td
                        className={`py-2.5 pr-3 font-mono font-semibold ${
                          entry.type === 'SETTLE'
                            ? 'text-slate-100'
                            : entry.type === 'HOLD'
                              ? 'text-amber-300'
                              : 'text-emerald-400'
                        }`}
                      >
                        {entry.type}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{entry.agentCode}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{entry.summary}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-100">
                        {entry.credits}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-emerald-300">
                        {entry.tokensSaved}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: 20 SHARED CAPABILITIES + 17 FUTURE ROADMAP WORKBENCHES + EXCLUSIONS */}
      {section === 'scope' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5">
              <h2 className="text-sm font-semibold text-slate-100">
                12 Shared Workspace Capabilities (W01–W12)
              </h2>
              <ul className="mt-3 divide-y divide-slate-800/70 text-xs">
                {WORKSPACE_CAPABILITIES.map((cap) => (
                  <li key={cap.code} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">
                        <span className="font-mono text-amber-300">{cap.code}</span> · {cap.name}
                        {cap.banglaLabel ? ` (${cap.banglaLabel})` : ''}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-400">{cap.track}</span>
                    </div>
                    <p className="mt-0.5 text-slate-400">{cap.summary}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5">
                <h2 className="text-sm font-semibold text-slate-100">
                  08 SI Automation Studio Capabilities (A01–A08 · কামের Flow)
                </h2>
                <ul className="mt-3 divide-y divide-slate-800/70 text-xs">
                  {AUTOMATION_CAPABILITIES.map((cap) => (
                    <li key={cap.code} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100">
                          <span className="font-mono text-emerald-400">{cap.code}</span> · {cap.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{cap.track}</span>
                      </div>
                      <p className="mt-0.5 text-slate-400">{cap.summary}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-rose-500/30 bg-[#0d1422] p-5">
                <h2 className="text-sm font-semibold text-rose-200">
                  Explicit Launch Scope Exclusions (Catalog v3.0)
                </h2>
                <ul className="mt-2.5 list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                  {SCOPE_EXCLUSIONS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* 17 Future Workbenches (T01–T17) explicitly marked Expansion / Research */}
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  17 Future Roadmap Workbenches (T01–T17)
                </h2>
                <p className="text-xs text-slate-400">
                  Explicitly labeled Expansion or Research Roadmap — not claimed as live v3.0 paid entitlements.
                </p>
              </div>
              <span className="font-mono text-[11px] text-amber-300">
                ROADMAP ONLY · NOT INCLUDED IN LAUNCH QUOTA
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {FUTURE_WORKBENCHES.map((wb) => (
                <div
                  key={wb.code}
                  className="rounded-lg border border-slate-800 bg-[#050d18] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="text-amber-300">{wb.code}</span>
                    <span
                      className={
                        wb.track === 'Expansion' ? 'text-emerald-400' : 'text-slate-400'
                      }
                    >
                      {wb.track} Roadmap
                    </span>
                  </div>
                  <h3 className="mt-1 text-xs font-semibold text-slate-100">{wb.name}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{wb.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: PDPA 2026 PRIVACY CONTROLS & 4 OWNER APPROVAL GATES */}
      {section === 'privacy' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-100">
                  PDPA 2026 Privacy, Export & Right to Erasure (W12)
                </h2>
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-[#050d18] p-3 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.pdpaTelemetryOptOut}
                  onChange={(e) =>
                    void updateRoutingSettings({ pdpaTelemetryOptOut: e.target.checked })
                  }
                  className="mt-0.5 accent-emerald-400"
                />
                <span>
                  <strong>Opt-out of model training & external telemetry</strong> — keep Second
                  Brain notes, uploaded files, and voice transcripts strictly scoped to this local
                  workspace.
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export Full Workspace JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmErase('notes_and_voice')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Erase Notes & Voice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmErase('full_reset')}
                  className="rounded-md border border-slate-700 bg-[#050d18] px-3 py-2 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-200"
                >
                  Reset Seed Baseline
                </button>
              </div>

              {confirmErase !== 'none' && (
                <div
                  role="alertdialog"
                  aria-label="Confirm data erasure"
                  className="rounded-lg border border-rose-500/50 bg-rose-950/35 p-3.5 space-y-2.5 text-xs"
                >
                  <p className="text-rose-100">
                    {confirmErase === 'notes_and_voice'
                      ? 'Confirm Right to Erasure: permanently clear all Synthetic ঘিলু notes and saved voice transcripts from IndexedDB?'
                      : 'Confirm full reset: restore all tables to the clean v3.0 starter seed state?'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleConfirmErase()}
                      className="rounded bg-rose-500 px-3 py-1 font-semibold text-white hover:bg-rose-400"
                    >
                      Confirm Erasure
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmErase('none')}
                      className="rounded border border-slate-700 px-3 py-1 text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 4 Owner Approval Gates + Brand Identity Verification */}
            <div className="lg:col-span-6 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-100">
                04 Owner Approval Gates (Catalog v3.0 Sign-Off)
              </h2>
              <ul className="divide-y divide-slate-800/80 text-xs">
                {OWNER_APPROVAL_GATES.map((gate) => (
                  <li key={gate.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-amber-300">{gate.gate}</span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                          gate.status === 'ready_for_signoff'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {gate.status === 'ready_for_signoff'
                          ? 'Ready for Sign-Off'
                          : 'Owner Review Pending'}
                      </span>
                    </div>
                    <p className="mt-0.5 font-semibold text-slate-100">{gate.title}</p>
                    <p className="mt-0.5 text-slate-400">{gate.criteria}</p>
                  </li>
                ))}
              </ul>

              {/* Official Identity Asset Lockup Preview */}
              <div className="border-t border-slate-800 pt-3">
                <p className="font-mono text-[11px] uppercase text-slate-400">
                  Gate 01 Verified Official Assets
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-3 items-center">
                  <img
                    src={BRAND_ASSETS.portraitAppIcon}
                    alt="Official 1024px Portrait App Icon"
                    className="h-14 w-14 rounded-md border border-amber-400/30 object-cover"
                  />
                  <img
                    src={BRAND_ASSETS.wordmarkDark}
                    alt="Official Dark Wordmark"
                    className="h-10 w-full object-contain"
                  />
                  <img
                    src={BRAND_ASSETS.heroDisplayBanner}
                    alt="Official Display Picture Unchanged"
                    className="h-14 w-full rounded border border-slate-700 object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
