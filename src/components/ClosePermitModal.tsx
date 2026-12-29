import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import type { PermitRecord, TriState } from '../types/permit';
import { closePermitRecord } from '../services/permitService';
import { SignaturePad } from './SignaturePad';

interface ClosePermitModalProps {
  permit: PermitRecord;
  onClose: () => void;
  onClosed: () => void;
}

export function ClosePermitModal({ permit, onClose, onClosed }: ClosePermitModalProps) {
  const [handedBackBy, setHandedBackBy] = useState(permit.receiverName);
  const [closedBy, setClosedBy] = useState(permit.issuerName);
  const [lotoRestored, setLotoRestored] = useState<TriState>(permit.isolation.required ? 'yes' : 'na');
  const [criticalChecksDone, setCriticalChecksDone] = useState(true);
  const [remarks, setRemarks] = useState(
    'Work completed safely. All tools and equipment removed. Area cleaned and restored to original condition.',
  );
  const [handedBackSignature, setHandedBackSignature] = useState<string | null>(null);
  const [closedBySignature, setClosedBySignature] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!handedBackBy.trim() || !closedBy.trim()) {
      setError('Both Handed Back By and Closed By names are required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await closePermitRecord(permit.id, {
        closedAtIso: new Date().toISOString(),
        handedBackBy: handedBackBy.trim().slice(0, 100),
        closedBy: closedBy.trim().slice(0, 100),
        lotoRestored,
        criticalChecksDone,
        remarks: remarks.trim().slice(0, 400),
        ...(handedBackSignature ? { handedBackSignature } : {}),
        ...(closedBySignature ? { closedBySignature } : {}),
      });
      onClosed();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not close permit.');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold font-display text-slate-900">Close & Hand Back Permit</h2>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              {permit.permitNumber} · {permit.machineId} · {permit.area}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-900">
            Equipment cannot be operated until the operating and receiving departments have jointly checked the equipment and verified area restoration.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Handed Back By (Receiver) *
              </label>
              <input
                type="text"
                required
                value={handedBackBy}
                onChange={(e) => setHandedBackBy(e.target.value)}
                maxLength={100}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Closed / Verified By (Issuer) *
              </label>
              <input
                type="text"
                required
                value={closedBy}
                onChange={(e) => setClosedBy(e.target.value)}
                maxLength={100}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              LOTO Restored / Removed
            </label>
            <div className="inline-flex rounded-md border border-slate-300 overflow-hidden">
              {(['yes', 'no', 'na'] as TriState[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setLotoRestored(opt)}
                  className={`px-4 py-1.5 text-xs font-semibold uppercase cursor-pointer transition-colors ${
                    lotoRestored === opt
                      ? 'bg-[#0052cc] text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt === 'na' ? 'N/A' : opt}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={criticalChecksDone}
              onChange={(e) => setCriticalChecksDone(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#0052cc]"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              Critical safety checks completed. All tools, tags, waste, and personnel cleared from the work area.
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Closure Remarks
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              maxLength={400}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <SignaturePad
              label="Receiver Handback Signature"
              signerName={handedBackBy}
              required={false}
              value={handedBackSignature}
              onChange={setHandedBackSignature}
            />
            <SignaturePad
              label="Issuer Closure Signature"
              signerName={closedBy}
              required={false}
              value={closedBySignature}
              onChange={setClosedBySignature}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-md cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Closing...' : 'Confirm Close Permit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
