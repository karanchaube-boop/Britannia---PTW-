import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Eye,
  CheckSquare,
  AlertOctagon,
  Flame,
  ArrowUpFromLine,
  Box,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import type { PermitRecord, PermitType } from '../types/permit';
import { getDerivedStatus, getTodayKey, formatShortDateTime } from '../utils/permitUtils';
import { PermitTypeLabel, StatusIndicator } from './PermitBadges';

type DashboardTab = 'active' | 'today' | 'expired' | 'closed' | 'all';

interface LiveDashboardProps {
  permits: PermitRecord[];
  loading: boolean;
  onCreateNew: (presetType?: PermitType) => void;
  onViewPermit: (permit: PermitRecord) => void;
  onClosePermit: (permit: PermitRecord) => void;
}

export function LiveDashboard({
  permits,
  loading,
  onCreateNew,
  onViewPermit,
  onClosePermit,
}: LiveDashboardProps) {
  const [tab, setTab] = useState<DashboardTab>('active');
  const [typeFilter, setTypeFilter] = useState<PermitType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const todayKey = getTodayKey();
  const nowMs = Date.now();

  const stats = useMemo(() => {
    let activeCount = 0;
    let closedToday = 0;
    let hotActive = 0;
    let heightActive = 0;
    let confinedActive = 0;
    let expiredCount = 0;

    for (const p of permits) {
      const derived = getDerivedStatus(p, nowMs);
      if (derived === 'active') {
        activeCount++;
        if (p.permitType === 'hot') hotActive++;
        if (p.permitType === 'height') heightActive++;
        if (p.permitType === 'confined') confinedActive++;
      } else if (derived === 'expired') {
        expiredCount++;
        if (p.permitType === 'hot') hotActive++;
        if (p.permitType === 'height') heightActive++;
        if (p.permitType === 'confined') confinedActive++;
      } else if (p.closure?.closedAtIso?.startsWith(todayKey) || p.dateKey === todayKey) {
        closedToday++;
      }
    }

    return { activeCount, closedToday, hotActive, heightActive, confinedActive, expiredCount };
  }, [permits, todayKey, nowMs]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return permits.filter((p) => {
      const derived = getDerivedStatus(p, nowMs);
      if (tab === 'active' && derived !== 'active' && derived !== 'expired') return false;
      if (tab === 'today' && p.dateKey !== todayKey) return false;
      if (tab === 'expired' && derived !== 'expired') return false;
      if (tab === 'closed' && derived !== 'closed') return false;

      if (typeFilter !== 'all' && p.permitType !== typeFilter) return false;

      if (q) {
        const hay = [
          p.permitNumber,
          p.machineId,
          p.area,
          p.issuerName,
          p.receiverName,
          p.description,
          p.workingAgency,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [permits, tab, typeFilter, searchQuery, todayKey, nowMs]);

  return (
    <div className="space-y-6">
      {/* Summary Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900">
            Live Active Permits
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Shared plant-floor visibility for active work, machine lockouts, and shift authorizations.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          Date {todayKey} · Real-time sync
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
            <span>Active Permits</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-2 text-3xl font-bold font-display tabular-nums text-slate-900">
            {loading ? '—' : stats.activeCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stats.expiredCount > 0 ? `${stats.expiredCount} overdue / expired` : 'Within validity window'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
            <span>Closed Today</span>
            <CheckSquare className="w-4 h-4 text-slate-500 shrink-0" />
          </div>
          <div className="mt-2 text-3xl font-bold font-display tabular-nums text-slate-900">
            {loading ? '—' : stats.closedToday}
          </div>
          <div className="mt-1 text-xs text-slate-500">Handed back & verified</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
            <span>Hot Work Active</span>
            <Flame className="w-4 h-4 text-red-600 shrink-0" />
          </div>
          <div className="mt-2 text-3xl font-bold font-display tabular-nums text-red-700">
            {loading ? '—' : stats.hotActive}
          </div>
          <div className="mt-1 text-xs text-slate-500">Fire watch mandatory</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
            <span>Height Work Active</span>
            <ArrowUpFromLine className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="mt-2 text-3xl font-bold font-display tabular-nums text-amber-700">
            {loading ? '—' : stats.heightActive}
          </div>
          <div className="mt-1 text-xs text-slate-500">Elevation ≥ 1.8 meters</div>
        </div>
      </div>

      {/* Contextual Alert Strip for Confined Space or Expired */}
      {(stats.confinedActive > 0 || stats.expiredCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-xs text-red-900">
          <div className="flex items-center gap-2 font-medium">
            <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" />
            <span>
              {stats.confinedActive > 0 && `${stats.confinedActive} Confined Space entry active (continuous hole watch required). `}
              {stats.expiredCount > 0 && `${stats.expiredCount} permit(s) exceeded valid time — renew or close immediately.`}
            </span>
          </div>
          {stats.expiredCount > 0 && (
            <button
              type="button"
              onClick={() => setTab('expired')}
              className="font-semibold underline hover:text-red-950 whitespace-nowrap cursor-pointer"
            >
              Review Expired
            </button>
          )}
        </div>
      )}

      {/* Quick Issue Strip (Mobile-Friendly Entry Points) */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="text-xs font-semibold text-slate-700">Issue New Permit by Type</div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onCreateNew('general')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:border-blue-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0052cc]" />
            General / Cold
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('height')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowUpFromLine className="w-3.5 h-3.5 text-amber-600" />
            Work at Height
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('hot')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:bg-red-50 hover:border-red-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-red-600" />
            Hot Work
          </button>
          <button
            type="button"
            onClick={() => onCreateNew('confined')}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:bg-orange-50 hover:border-orange-300 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Box className="w-3.5 h-3.5 text-orange-800" />
            Confined Space
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
            {(
              [
                ['active', 'Active / Live'],
                ['today', 'Today'],
                ['expired', 'Expired'],
                ['closed', 'Closed'],
                ['all', 'All Recent'],
              ] as [DashboardTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search machine, area, name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as PermitType | 'all')}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc] cursor-pointer"
            >
              <option value="all">All Permit Types</option>
              <option value="general">General / Cold</option>
              <option value="height">Work at Height</option>
              <option value="hot">Hot Work</option>
              <option value="confined">Confined Space</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 sm:p-14 text-center flex flex-col items-center gap-3">
            <FileText className="w-9 h-9 text-slate-300" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {permits.length === 0 ? 'No permits issued yet' : 'No matching permits found'}
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {permits.length === 0
                  ? 'Start by issuing a General/Cold, Work at Height, Hot Work, or Confined Space Entry permit with LOTO photo evidence.'
                  : 'Try adjusting your search query, status tab, or permit type filter.'}
              </p>
            </div>
            {permits.length === 0 && (
              <button
                type="button"
                onClick={() => onCreateNew()}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0052cc] hover:bg-[#003e99] rounded-md transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Create First Permit
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Permit No.</th>
                    <th className="py-3 px-4 whitespace-nowrap">Type</th>
                    <th className="py-3 px-4 whitespace-nowrap">Machine / ID</th>
                    <th className="py-3 px-4">Area / Work</th>
                    <th className="py-3 px-4 whitespace-nowrap">Shift / Valid</th>
                    <th className="py-3 px-4">Issuer / Receiver</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filtered.map((p) => {
                    const derived = getDerivedStatus(p, nowMs);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {p.permitNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <PermitTypeLabel type={p.permitType} />
                        </td>
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {p.machineId}
                        </td>
                        <td className="py-3 px-4 max-w-[260px]">
                          <div className="text-xs font-semibold text-slate-900 truncate">{p.area}</div>
                          <div className="text-xs text-slate-500 truncate">{p.description}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-xs font-mono tabular-nums text-slate-900">
                            Shift {p.shift} · {p.validFrom}–{p.validTo}
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">{p.dateKey}</div>
                        </td>
                        <td className="py-3 px-4 max-w-[190px]">
                          <div className="text-xs text-slate-900 truncate">{p.issuerName}</div>
                          <div className="text-xs text-slate-500 truncate">Rcv: {p.receiverName}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusIndicator status={derived} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewPermit(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            {p.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => onClosePermit(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                              >
                                Close
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200">
              {filtered.map((p) => {
                const derived = getDerivedStatus(p, nowMs);
                return (
                  <div key={p.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {p.permitNumber}
                        </div>
                        <div className="mt-0.5">
                          <PermitTypeLabel type={p.permitType} />
                        </div>
                      </div>
                      <StatusIndicator status={derived} />
                    </div>
                    <div className="text-xs text-slate-700 space-y-0.5">
                      <div>
                        <span className="font-semibold text-slate-900">Machine:</span>{' '}
                        <span className="font-mono">{p.machineId}</span> · {p.area}
                      </div>
                      <div className="text-slate-600 line-clamp-2">{p.description}</div>
                      <div className="text-slate-500 font-mono tabular-nums pt-0.5">
                        Shift {p.shift} · {p.validFrom}–{p.validTo} · {p.dateKey}
                      </div>
                      <div className="text-slate-500">
                        Issuer: {p.issuerName} · Rcv: {p.receiverName}
                      </div>
                      {p.closure?.closedAtIso && (
                        <div className="text-slate-500 font-mono tabular-nums">
                          Closed: {formatShortDateTime(p.closure.closedAtIso)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onViewPermit(p)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-md cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View Details
                      </button>
                      {p.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onClosePermit(p)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md cursor-pointer"
                        >
                          Close Permit
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
