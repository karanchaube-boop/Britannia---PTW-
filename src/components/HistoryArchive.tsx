import { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, Eye, Search, FileSpreadsheet } from 'lucide-react';
import type { DerivedStatus, PermitRecord, PermitType } from '../types/permit';
import {
  exportPermitsToCsv,
  formatShortDateTime,
  getDerivedStatus,
  getTodayKey,
} from '../utils/permitUtils';
import { fetchPermitsByDate, fetchRecentPermits } from '../services/permitService';
import { PermitTypeLabel, StatusIndicator } from './PermitBadges';

interface HistoryArchiveProps {
  onViewPermit: (permit: PermitRecord) => void;
}

export function HistoryArchive({ onViewPermit }: HistoryArchiveProps) {
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'date'>('all');
  const [selectedDate, setSelectedDate] = useState(getTodayKey());
  const [typeFilter, setTypeFilter] = useState<PermitType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<DerivedStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [records, setRecords] = useState<PermitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const load =
      dateFilterMode === 'date'
        ? fetchPermitsByDate(selectedDate)
        : fetchRecentPermits(250);

    load
      .then((data) => {
        if (!cancelled) setRecords(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load archive.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dateFilterMode, selectedDate]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return records.filter((p) => {
      if (typeFilter !== 'all' && p.permitType !== typeFilter) return false;
      const derived = getDerivedStatus(p, nowMs);
      if (statusFilter !== 'all' && derived !== statusFilter) return false;

      if (q) {
        const hay = [
          p.permitNumber,
          p.machineId,
          p.area,
          p.issuerName,
          p.receiverName,
          p.description,
          p.workingAgency,
          p.isolation.lockNumbers,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, typeFilter, statusFilter, searchQuery]);

  function handleExportCsv() {
    const label = dateFilterMode === 'date' ? selectedDate : 'all-recent';
    exportPermitsToCsv(filtered, `ptw-daily-log-${label}.csv`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900">
            History & Daily Archive
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse archived permits by issuance date, filter by machine or personnel, and export daily CSV logs.
          </p>
        </div>
        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export to CSV ({filtered.length})
        </button>
      </div>

      {/* Filters Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Date Mode Segmented Toggle */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
            <button
              type="button"
              onClick={() => setDateFilterMode('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                dateFilterMode === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              All Dates
            </button>
            <button
              type="button"
              onClick={() => setDateFilterMode('date')}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                dateFilterMode === 'date' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              By Date
            </button>
          </div>

          {dateFilterMode === 'date' && (
            <div className="relative flex items-center shrink-0">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pl-9 pr-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>
          )}

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search machine number, permit ID, area, issuer, receiver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as PermitType | 'all')}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="general">General / Cold</option>
            <option value="height">Work at Height</option>
            <option value="hot">Hot Work</option>
            <option value="confined">Confined Space</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DerivedStatus | 'all')}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-3">
          <span className="tabular-nums">
            Showing {filtered.length} record{filtered.length === 1 ? '' : 's'}
            {dateFilterMode === 'date' ? ` for ${selectedDate}` : ' (most recent)'}
          </span>
          <span className="font-mono">Retention policy: 6 months</span>
        </div>
      </div>

      {/* Results Table / Cards */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-700">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center gap-2">
            <FileSpreadsheet className="w-8 h-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-800">No archived records match these filters</p>
            <p className="text-xs text-slate-500">
              {dateFilterMode === 'date'
                ? `No permits found on ${selectedDate}. Switch to All Dates or pick another day.`
                : 'Adjust your search query or filters.'}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Date / Shift</th>
                    <th className="py-3 px-4">Permit No.</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Machine ID</th>
                    <th className="py-3 px-4">Area</th>
                    <th className="py-3 px-4">Issuer / Receiver</th>
                    <th className="py-3 px-4">Closed At</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filtered.map((p) => {
                    const derived = getDerivedStatus(p);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => onViewPermit(p)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                          <div>{p.dateKey}</div>
                          <div className="text-slate-500">Shift {p.shift}</div>
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {p.permitNumber}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <PermitTypeLabel type={p.permitType} />
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {p.machineId}
                        </td>
                        <td className="py-3 px-4 max-w-[180px] truncate text-slate-700">{p.area}</td>
                        <td className="py-3 px-4 max-w-[180px]">
                          <div className="truncate text-slate-900">{p.issuerName}</div>
                          <div className="truncate text-slate-500">{p.receiverName}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {p.closure ? formatShortDateTime(p.closure.closedAtIso) : '—'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusIndicator status={derived} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onViewPermit(p);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0052cc] hover:bg-blue-50 rounded cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Open
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-200">
              {filtered.map((p) => {
                const derived = getDerivedStatus(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onViewPermit(p)}
                    className="w-full text-left p-4 space-y-1.5 hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {p.permitNumber}
                      </span>
                      <StatusIndicator status={derived} />
                    </div>
                    <div className="flex items-center gap-2">
                      <PermitTypeLabel type={p.permitType} />
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-xs text-slate-700">{p.machineId}</span>
                    </div>
                    <div className="text-xs text-slate-600">
                      {p.area} · {p.dateKey} (Shift {p.shift})
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.issuerName} / {p.receiverName}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
