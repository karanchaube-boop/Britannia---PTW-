import { useState } from 'react';
import { CheckCircle2, Download, LayoutDashboard, AlertCircle } from 'lucide-react';
import type { PermitEvidence, PermitRecord } from '../types/permit';
import { PERMIT_TYPE_META } from '../data/permitTemplates';
import { generateFullPermitPdf } from '../utils/pdfGenerator';
import { BritanniaLogo } from './BritanniaLogo';

interface PermitIssuedModalProps {
  permit: PermitRecord;
  evidence?: { loto: PermitEvidence | null; area: PermitEvidence | null };
  onBackToDashboard: () => void;
}

export function PermitIssuedModal({
  permit,
  evidence,
  onBackToDashboard,
}: PermitIssuedModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const meta = PERMIT_TYPE_META[permit.permitType];

  async function handleDownloadPdf() {
    setDownloading(true);
    setError(null);
    try {
      const fileName = await generateFullPermitPdf(permit, evidence);
      setDownloadedFile(fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate PDF.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4 no-print">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md shadow-xl">
        <div className="bg-white px-6 py-3 border-b border-slate-100 flex items-center justify-between gap-3 rounded-t-lg">
          <BritanniaLogo className="h-9" />
          <span className="text-[11px] font-semibold text-slate-500">Digital PTW</span>
        </div>
        <div className="bg-[#0052cc] px-6 py-4 text-white flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 shrink-0" />
          <div>
            <h2 className="text-base font-bold font-display">Permit Issued Successfully</h2>
            <p className="text-xs text-blue-100 mt-0.5">{meta.title}</p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Generated Permit ID
              </div>
              <div className="text-base font-bold font-mono text-slate-900 mt-0.5 break-all">
                {permit.permitNumber}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {permit.area} · Machine {permit.machineId} · Shift {permit.shift}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded shrink-0">
              ACTIVE
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Your permit record and LOTO / Work Area photo evidence have been saved to the cloud database. Download the official A4 PDF copy for site display or shift records.
          </p>

          {downloadedFile && (
            <div className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-2.5 break-all">
              Downloaded: {downloadedFile}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPdf}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#0052cc] hover:bg-[#003e99] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {downloading ? 'Generating Full Permit PDF...' : 'Download Full Permit PDF'}
            </button>

            <button
              type="button"
              onClick={onBackToDashboard}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
