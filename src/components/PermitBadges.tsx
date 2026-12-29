import { AlertOctagon, CheckCircle2, Flame, ShieldCheck, ArrowUpFromLine, Box, Clock } from 'lucide-react';
import type { DerivedStatus, PermitType } from '../types/permit';
import { PERMIT_TYPE_META } from '../data/permitTemplates';

export function StatusIndicator({ status }: { status: DerivedStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Active
      </span>
    );
  }
  if (status === 'expired') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 whitespace-nowrap">
        <AlertOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" />
        Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      Closed
    </span>
  );
}

export function StatusTag({ status }: { status: DerivedStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Active
      </span>
    );
  }
  if (status === 'expired') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold bg-red-50 text-red-800 border border-red-200 rounded whitespace-nowrap">
        <AlertOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" />
        Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300 rounded whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      Closed
    </span>
  );
}

export function PermitTypeIcon({ type, className = 'w-4 h-4' }: { type: PermitType; className?: string }) {
  switch (type) {
    case 'hot':
      return <Flame className={`${className} text-red-600 shrink-0`} />;
    case 'height':
      return <ArrowUpFromLine className={`${className} text-amber-600 shrink-0`} />;
    case 'confined':
      return <Box className={`${className} text-orange-800 shrink-0`} />;
    default:
      return <ShieldCheck className={`${className} text-[#0052cc] shrink-0`} />;
  }
}

export function PermitTypeLabel({ type }: { type: PermitType }) {
  const meta = PERMIT_TYPE_META[type];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 whitespace-nowrap">
      <PermitTypeIcon type={type} className="w-3.5 h-3.5" />
      {meta.shortTitle}
    </span>
  );
}
