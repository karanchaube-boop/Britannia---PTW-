import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Printer,
  CheckCircle2,
  Trash2,
  Plus,
  X,
  ZoomIn,
  AlertTriangle,
} from 'lucide-react';
import type {
  EntryRegisterRow,
  PermitEvidence,
  PermitRecord,
  RenewalEntry,
  TriState,
} from '../types/permit';
import {
  ENERGY_ISOLATION_ITEMS,
  PERMIT_TYPE_META,
  PPE_BY_TYPE,
  SPECIFIC_CHECKS_BY_TYPE,
} from '../data/permitTemplates';
import {
  computeValidToIso,
  formatBytes,
  formatShortDateTime,
  getDerivedStatus,
} from '../utils/permitUtils';
import {
  deletePermitAsAdmin,
  fetchPermitEvidence,
  renewPermitRecord,
  updateEntryRegisterRecord,
} from '../services/permitService';
import { StatusTag } from './PermitBadges';
import { generateFullPermitPdf } from '../utils/pdfGenerator';
import { BritanniaLogo } from './BritanniaLogo';

interface PermitDetailViewProps {
  permit: PermitRecord;
  isAdmin: boolean;
  onBack: () => void;
  onOpenCloseModal: (permit: PermitRecord) => void;
  onDeleted: () => void;
  onUpdated: (updated: PermitRecord) => void;
}

function triLabel(val?: TriState) {
  if (val === 'yes') return 'YES';
  if (val === 'no') return 'NO';
  return 'N/A';
}

function triClass(val?: TriState) {
  if (val === 'yes') return 'text-emerald-800 font-semibold';
  if (val === 'no') return 'text-red-700 font-semibold';
  return 'text-slate-500';
}

export function PermitDetailView({
  permit,
  isAdmin,
  onBack,
  onOpenCloseModal,
  onDeleted,
  onUpdated,
}: PermitDetailViewProps) {
  const [evidence, setEvidence] = useState<{ loto: PermitEvidence | null; area: PermitEvidence | null }>({
    loto: null,
    area: null,
  });
  const [loadingPhotos, setLoadingPhotos] = useState(true);
  const [zoomPhoto, setZoomPhoto] = useState<{ title: string; url: string } | null>(null);

  // Same-day Renewal state
  const [showRenewalForm, setShowRenewalForm] = useState(false);
  const [renewalFrom, setRenewalFrom] = useState(permit.validTo);
  const [renewalTo, setRenewalTo] = useState('22:00');
  const [renewalAuth, setRenewalAuth] = useState(permit.issuerName);
  const [renewalRecv, setRenewalRecv] = useState(permit.receiverName);
  const [savingRenewal, setSavingRenewal] = useState(false);

  // Confined Space Entry / Exit Register
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [entryName, setEntryName] = useState('');
  const [entryTime, setEntryTime] = useState('');
  const [exitTime, setExitTime] = useState('');
  const [turnNo, setTurnNo] = useState('1');
  const [entryCondition, setEntryCondition] = useState('Normal');
  const [entrySign, setEntrySign] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const meta = PERMIT_TYPE_META[permit.permitType];
  const derived = getDerivedStatus(permit);
  const ppeItems = PPE_BY_TYPE[permit.permitType];
  const specificItems = SPECIFIC_CHECKS_BY_TYPE[permit.permitType];

  useEffect(() => {
    let cancelled = false;
    setLoadingPhotos(true);
    fetchPermitEvidence(permit.id)
      .then((res) => {
        if (!cancelled) setEvidence(res);
      })
      .catch(() => {
        // leave empty gracefully
      })
      .finally(() => {
        if (!cancelled) setLoadingPhotos(false);
      });
    return () => {
      cancelled = true;
    };
  }, [permit.id]);

  async function handleAddRenewal(e: React.FormEvent) {
    e.preventDefault();
    if (!renewalAuth.trim() || !renewalRecv.trim()) return;
    setSavingRenewal(true);
    setActionError(null);
    const nextEntry: RenewalEntry = {
      date: permit.dateKey,
      from: renewalFrom,
      to: renewalTo,
      authorizedBy: renewalAuth.trim().slice(0, 80),
      receivedBy: renewalRecv.trim().slice(0, 80),
    };
    const updatedRenewals = [...permit.renewals, nextEntry].slice(0, 10);
    const newValidToIso = computeValidToIso(permit.dateKey, permit.validFrom, renewalTo);
    try {
      await renewPermitRecord(permit.id, updatedRenewals, renewalTo, newValidToIso);
      onUpdated({
        ...permit,
        renewals: updatedRenewals,
        validTo: renewalTo,
        validToIso: newValidToIso,
      });
      setShowRenewalForm(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not add renewal.');
    } finally {
      setSavingRenewal(false);
    }
  }

  async function handleAddEntryRow(e: React.FormEvent) {
    e.preventDefault();
    if (!entryName.trim()) return;
    setSavingEntry(true);
    setActionError(null);
    const row: EntryRegisterRow = {
      name: entryName.trim().slice(0, 80),
      entryTime: entryTime.trim() || new Date().toTimeString().slice(0, 5),
      exitTime: exitTime.trim(),
      turnNo: turnNo.trim().slice(0, 10),
      condition: entryCondition.trim().slice(0, 60),
      sign: entrySign.trim().slice(0, 30),
    };
    const updated = [...permit.entryRegister, row].slice(0, 15);
    try {
      await updateEntryRegisterRecord(permit.id, updated);
      onUpdated({ ...permit, entryRegister: updated });
      setEntryName('');
      setEntryTime('');
      setExitTime('');
      setTurnNo(String(updated.length + 1));
      setEntrySign('');
      setShowEntryForm(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update entry register.');
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setActionError(null);
    try {
      await deletePermitAsAdmin(permit.id);
      onDeleted();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Only verified EHS Admin can delete permits.');
      setDeleting(false);
    }
  }

  async function handleDownloadPdf() {
    setDownloadingPdf(true);
    setActionError(null);
    try {
      await generateFullPermitPdf(permit, evidence);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not generate permit PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  const groupedSpecific: Record<string, typeof specificItems> = {};
  for (const item of specificItems) {
    groupedSpecific[item.group] = groupedSpecific[item.group] || [];
    groupedSpecific[item.group].push(item);
  }

  return (
    <div className="space-y-4">
      {/* Action Toolbar (Hidden in Print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0052cc] hover:bg-[#003e99] disabled:opacity-60 rounded-md cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloadingPdf ? 'Generating PDF...' : 'Download PDF'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>

          {permit.status === 'active' && (
            <button
              type="button"
              onClick={() => onOpenCloseModal(permit)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Close Permit
            </button>
          )}

          {isAdmin && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}
          {isAdmin && confirmDelete && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-3 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-md cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {actionError && (
        <div className="no-print flex items-start gap-2 bg-red-50 border border-red-200 rounded-md p-3 text-xs text-red-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Printable Official Permit Sheet */}
      <article className="print-sheet bg-white border border-slate-300 rounded-lg overflow-hidden">
        {/* Official Controlled Form Header */}
        <div className="border-b-2 border-slate-900 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-3 p-4 border-b md:border-b-0 md:border-r border-slate-300 flex flex-col items-center justify-center bg-white gap-1.5">
            <BritanniaLogo className="h-11" />
            <div className="text-[11px] font-semibold text-slate-600 text-center">
              Corporate EHS Management
            </div>
          </div>
          <div className="md:col-span-6 p-4 flex flex-col justify-center items-center text-center border-b md:border-b-0 md:border-r border-slate-300">
            <div className="text-xs font-semibold tracking-wide text-slate-600">
              CORPORATE EHS MANAGEMENT SYSTEM
            </div>
            <h1 className="text-base sm:text-lg font-extrabold font-display text-slate-900 mt-0.5">
              {meta.formHeading}
            </h1>
            <div className="text-xs text-red-700 font-medium mt-1">{meta.warningNote}</div>
          </div>
          <div className="md:col-span-3 p-4 text-xs font-mono space-y-1 bg-slate-50">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">DOC:</span>
              <span className="font-semibold text-slate-900 text-right">{permit.docId}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">REV:</span>
              <span className="font-semibold text-slate-900">{meta.revision} ({meta.effectiveDate})</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">PTW NO:</span>
              <span className="font-bold text-[#0052cc]">{permit.permitNumber}</span>
            </div>
            <div className="pt-1 flex justify-end">
              <StatusTag status={derived} />
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Section A: General Info */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Section A — General Permit Details
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 border-x border-b border-slate-300 text-xs">
              <div className="p-2.5 border-b border-r border-slate-200">
                <div className="text-slate-500">Date of Issue</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">{permit.dateKey}</div>
              </div>
              <div className="p-2.5 border-b sm:border-r border-slate-200">
                <div className="text-slate-500">Shift & Validity</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">
                  Shift {permit.shift} · {permit.validFrom}–{permit.validTo}
                </div>
              </div>
              <div className="p-2.5 border-b border-r border-slate-200">
                <div className="text-slate-500">Location / Area</div>
                <div className="font-semibold text-slate-900 mt-0.5">{permit.area}</div>
              </div>
              <div className="p-2.5 border-b border-slate-200">
                <div className="text-slate-500">Machine / Equipment ID</div>
                <div className="font-mono font-bold text-slate-900 mt-0.5">{permit.machineId}</div>
              </div>
              <div className="col-span-2 sm:col-span-4 p-2.5 border-b border-slate-200">
                <div className="text-slate-500">Work Description / Purpose</div>
                <div className="font-medium text-slate-900 mt-0.5">{permit.description}</div>
              </div>
              <div className="p-2.5 border-b sm:border-b-0 border-r border-slate-200">
                <div className="text-slate-500">Permit Issuer</div>
                <div className="font-semibold text-slate-900 mt-0.5">{permit.issuerName}</div>
              </div>
              <div className="p-2.5 border-b sm:border-b-0 sm:border-r border-slate-200">
                <div className="text-slate-500">Permit Receiver</div>
                <div className="font-semibold text-slate-900 mt-0.5">{permit.receiverName}</div>
              </div>
              <div className="p-2.5 border-r border-slate-200">
                <div className="text-slate-500">Working Agency</div>
                <div className="font-medium text-slate-900 mt-0.5">{permit.workingAgency || '—'}</div>
              </div>
              <div className="p-2.5">
                <div className="text-slate-500">In-Charge / Dept Informed</div>
                <div className="font-medium text-slate-900 mt-0.5">
                  {permit.inChargeName || '—'} · Dept: {permit.deptInformed ? 'YES' : 'NO'}
                </div>
              </div>
            </div>
            {permit.workers.length > 0 && (
              <div className="border-x border-b border-slate-300 px-3 py-2 text-xs text-slate-800">
                <span className="font-semibold text-slate-600 mr-2">Working Personnel:</span>
                {permit.workers.map((w, i) => `${i + 1}) ${w}`).join('   ·   ')}
              </div>
            )}
          </section>

          {/* Gas Test & Special Meta (Hot & Confined) */}
          {(permit.permitType === 'hot' || permit.permitType === 'confined') && (
            <section className="print-break-inside-avoid">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
                {permit.permitType === 'confined'
                  ? 'Gas Test & Standby Controls (Confined Space)'
                  : 'Flame Source, Fire Watcher & Gas Test (Hot Work)'}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 border-x border-b border-slate-300 text-xs">
                {permit.permitType === 'hot' && (
                  <>
                    <div className="p-2.5 border-b border-r border-slate-200">
                      <div className="text-slate-500">Type of Flame</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{permit.specificMeta.flameType || '—'}</div>
                    </div>
                    <div className="p-2.5 border-b sm:border-r border-slate-200">
                      <div className="text-slate-500">Fire Watcher</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{permit.specificMeta.fireWatcherName || '—'}</div>
                    </div>
                    <div className="p-2.5 border-b border-r border-slate-200">
                      <div className="text-slate-500">LEL % / UEL %</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5">
                        {permit.specificMeta.gasTest?.lel || '0'}% / {permit.specificMeta.gasTest?.uel || '0'}%
                      </div>
                    </div>
                    <div className="p-2.5 border-b border-slate-200">
                      <div className="text-slate-500">Wind Considered</div>
                      <div className={`mt-0.5 ${triClass(permit.specificMeta.windConsidered)}`}>
                        {triLabel(permit.specificMeta.windConsidered)}
                      </div>
                    </div>
                    <div className="col-span-2 p-2.5 border-r border-slate-200">
                      <div className="text-slate-500">Flammable Material</div>
                      <div className="text-slate-900 mt-0.5">{permit.specificMeta.flammableMaterial || 'None specified'}</div>
                    </div>
                    <div className="col-span-2 p-2.5">
                      <div className="text-slate-500">Spark Protection Provisions</div>
                      <div className="text-slate-900 mt-0.5">{permit.specificMeta.sparkProtection || '—'}</div>
                    </div>
                  </>
                )}
                {permit.permitType === 'confined' && (
                  <>
                    <div className="col-span-2 p-2.5 border-b border-r border-slate-200">
                      <div className="text-slate-500">Confined Space Described</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {permit.specificMeta.confinedSpaceDesc || permit.description}
                      </div>
                    </div>
                    <div className="p-2.5 border-b border-r border-slate-200">
                      <div className="text-slate-500">Hole Watcher / Observer</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {permit.specificMeta.holeWatcherName || '—'}
                      </div>
                    </div>
                    <div className="p-2.5 border-b border-slate-200">
                      <div className="text-slate-500">Rescue Plan Attached</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {permit.specificMeta.rescuePlanAttached ? 'YES — Briefed' : 'NO'}
                      </div>
                    </div>
                    <div className="p-2.5 border-r border-slate-200">
                      <div className="text-slate-500">Oxygen (O2 %)</div>
                      <div className="font-mono font-bold text-slate-900 mt-0.5">
                        {permit.specificMeta.gasTest?.oxygen || '—'}% (20.5–23.0%)
                      </div>
                    </div>
                    <div className="p-2.5 border-r border-slate-200">
                      <div className="text-slate-500">Combustibles (% LEL)</div>
                      <div className="font-mono font-semibold text-slate-900 mt-0.5">
                        {permit.specificMeta.gasTest?.lel || '0'}%
                      </div>
                    </div>
                    <div className="p-2.5 border-r border-slate-200">
                      <div className="text-slate-500">Toxic &lt; TLV</div>
                      <div className={`mt-0.5 ${triClass(permit.specificMeta.gasTest?.toxicBelowTlv)}`}>
                        {triLabel(permit.specificMeta.gasTest?.toxicBelowTlv)}
                      </div>
                    </div>
                    <div className="p-2.5">
                      <div className="text-slate-500">Plant Operating</div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {permit.plantOperating ? 'YES' : 'NO'}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>
          )}

          {/* Height Work Meta */}
          {permit.permitType === 'height' && (
            <section className="print-break-inside-avoid">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
                Height Work JSA, Access Equipment & Lone Working Checks
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 border-x border-b border-slate-300 text-xs">
                <div className="p-2.5 border-r border-slate-200">
                  <div className="text-slate-500">JSA Conducted</div>
                  <div className={`mt-0.5 ${triClass(permit.specificMeta.jsaConducted)}`}>
                    {triLabel(permit.specificMeta.jsaConducted)}
                  </div>
                </div>
                <div className="p-2.5 border-r border-slate-200">
                  <div className="text-slate-500">JSA Trained</div>
                  <div className={`mt-0.5 ${triClass(permit.specificMeta.jsaTrained)}`}>
                    {triLabel(permit.specificMeta.jsaTrained)}
                  </div>
                </div>
                <div className="p-2.5 border-r border-slate-200">
                  <div className="text-slate-500">No Lone Working</div>
                  <div className={`mt-0.5 ${triClass(permit.specificMeta.loneWorkingEnsured)}`}>
                    {triLabel(permit.specificMeta.loneWorkingEnsured)}
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="text-slate-500">Equipment Used</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {[
                      permit.specificMeta.heightEquipmentUsed?.ladder && 'Ladder',
                      permit.specificMeta.heightEquipmentUsed?.scaffolding && 'Scaffolding',
                      permit.specificMeta.heightEquipmentUsed?.lifting && 'Lifting Eq.',
                    ]
                      .filter(Boolean)
                      .join(', ') || 'None specified'}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Cylinder & Safety Controls */}
          {permit.specificMeta.cylinderControls?.used && (
            <section className="print-break-inside-avoid">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
                Cylinder & Safety Controls
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 border-x border-b border-slate-300 text-xs">
                <div className="p-2.5 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <div className="text-slate-500">Selected Gas Cylinder(s)</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {permit.specificMeta.cylinderControls.cylinders.length > 0
                      ? permit.specificMeta.cylinderControls.cylinders.join(', ')
                      : 'None specified'}
                  </div>
                </div>
                <div className="p-2.5 border-b sm:border-b-0 sm:border-r border-slate-200">
                  <div className="text-slate-500">Flashback Arrestor</div>
                  <div className={`mt-0.5 ${triClass(permit.specificMeta.cylinderControls.flashbackArrestor)}`}>
                    {triLabel(permit.specificMeta.cylinderControls.flashbackArrestor)}
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="text-slate-500">Upright & Chained</div>
                  <div className={`mt-0.5 ${triClass(permit.specificMeta.cylinderControls.uprightChained)}`}>
                    {triLabel(permit.specificMeta.cylinderControls.uprightChained)}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* PPE Checklist */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Personal Protective Equipment (PPE) Checklist
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 border-x border-b border-slate-300 text-xs">
              {ppeItems.map((item) => {
                const checked = Boolean(permit.ppeChecks[item.id]);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 border-b border-r border-slate-200"
                  >
                    <span className="text-slate-800">
                      {item.label}
                      {item.mandatory && <span className="text-red-600 ml-0.5">*</span>}
                    </span>
                    <span className={checked ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                      {checked ? 'YES' : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Energy Isolation / LOTO */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Energy Isolation & LOTO Verification
            </h2>
            <div className="border-x border-b border-slate-300 text-xs divide-y divide-slate-200">
              {ENERGY_ISOLATION_ITEMS.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <span className="text-slate-800">
                    {idx + 1}. {item.label}
                  </span>
                  <span className={triClass(permit.isolation.checks[item.id])}>
                    {triLabel(permit.isolation.checks[item.id])}
                  </span>
                </div>
              ))}
              <div className="grid grid-cols-2 sm:grid-cols-4 bg-slate-50">
                <div className="p-2.5 border-r border-slate-200">
                  <div className="text-slate-500">Supply Isolated</div>
                  <div className="font-semibold uppercase text-slate-900">{permit.isolation.electricalSupply}</div>
                </div>
                <div className="p-2.5 border-r border-slate-200">
                  <div className="text-slate-500">Lock Number(s)</div>
                  <div className="font-mono font-semibold text-slate-900">{permit.isolation.lockNumbers || '—'}</div>
                </div>
                <div className="p-2.5 border-r border-slate-200">
                  <div className="text-slate-500">Isolator's Name</div>
                  <div className="font-semibold text-slate-900">{permit.isolation.isolatorName || '—'}</div>
                </div>
                <div className="p-2.5">
                  <div className="text-slate-500">Zero Energy Confirmed</div>
                  <div className="font-semibold text-slate-900">
                    {permit.isolation.equipmentIsolatedConfirmed ? 'YES' : 'NO'}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Form-Specific Checklists */}
          {Object.entries(groupedSpecific).map(([groupName, items]) => (
            <section key={groupName} className="print-break-inside-avoid">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
                {groupName}
              </h2>
              <div className="border-x border-b border-slate-300 text-xs divide-y divide-slate-200">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-1.5">
                    <span className="text-slate-800">{item.label}</span>
                    <span className={triClass(permit.specificChecks[item.id])}>
                      {triLabel(permit.specificChecks[item.id])}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}

          {/* Food Safety Checks */}
          {permit.specificMeta.foodSafety && (
            <section className="print-break-inside-avoid">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
                Food Safety Related Checks
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 border-x border-b border-slate-300 text-xs">
                <div className="flex justify-between gap-2 px-3 py-2 border-b border-r border-slate-200">
                  <span>1. Ingredients / food items nearby?</span>
                  <span className={triClass(permit.specificMeta.foodSafety.foodItemsNearby)}>
                    {triLabel(permit.specificMeta.foodSafety.foodItemsNearby)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 px-3 py-2 border-b border-slate-200">
                  <span>2. Area covered by tarpaulin / cloth?</span>
                  <span className={triClass(permit.specificMeta.foodSafety.tarpaulinCovered)}>
                    {triLabel(permit.specificMeta.foodSafety.tarpaulinCovered)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 px-3 py-2 border-r border-slate-200">
                  <span>3. Tarpaulin / covering clean?</span>
                  <span className={triClass(permit.specificMeta.foodSafety.tarpaulinClean)}>
                    {triLabel(permit.specificMeta.foodSafety.tarpaulinClean)}
                  </span>
                </div>
                <div className="flex justify-between gap-2 px-3 py-2">
                  <span>4. Any chance of cross-contamination?</span>
                  <span className={triClass(permit.specificMeta.foodSafety.crossContaminationChance)}>
                    {triLabel(permit.specificMeta.foodSafety.crossContaminationChance)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Mandatory Photo Evidence */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Photo Evidence (LOTO & Work Area Condition)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-x border-b border-slate-300 p-4">
              {(['loto', 'area'] as const).map((key) => {
                const photo = evidence[key];
                const label = key === 'loto' ? 'LOTO (Lockout / Tagout) Photo' : 'Work Area Condition Photo';
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-800">{label}</div>
                    {loadingPhotos ? (
                      <div className="aspect-[4/3] bg-slate-100 rounded border border-slate-200 animate-pulse" />
                    ) : photo ? (
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => setZoomPhoto({ title: label, url: photo.dataUrl })}
                          className="relative group block w-full overflow-hidden rounded border border-slate-300 bg-slate-100 aspect-[4/3] cursor-pointer"
                        >
                          <img
                            src={photo.dataUrl}
                            alt={label}
                            className="w-full h-full object-cover"
                          />
                          <span className="no-print absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-900/80 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity">
                            <ZoomIn className="w-3.5 h-3.5" />
                            Zoom
                          </span>
                        </button>
                        <div className="text-[11px] font-mono text-slate-500">
                          {formatShortDateTime(photo.capturedAtIso)} · {formatBytes(photo.sizeBytes)}
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-[4/3] border border-dashed border-slate-300 rounded flex items-center justify-center text-xs text-slate-500 bg-slate-50">
                        Photo not available
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Confined Space Entry / Exit Register */}
          {permit.permitType === 'confined' && (
            <section className="print-break-inside-avoid">
              <div className="flex items-center justify-between bg-slate-100 border border-slate-300 px-3 py-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Confined Space Entry / Exit Register ({permit.entryRegister.length}/15)
                </h2>
                {permit.status === 'active' && permit.entryRegister.length < 15 && (
                  <button
                    type="button"
                    onClick={() => setShowEntryForm((v) => !v)}
                    className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#0052cc] hover:text-[#003e99] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Log Entry
                  </button>
                )}
              </div>

              {showEntryForm && (
                <form
                  onSubmit={handleAddEntryRow}
                  className="no-print border-x border-b border-slate-300 bg-blue-50/50 p-3 grid grid-cols-2 sm:grid-cols-6 gap-2 items-end"
                >
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Name *</label>
                    <input
                      type="text"
                      required
                      value={entryName}
                      onChange={(e) => setEntryName(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Entry Time</label>
                    <input
                      type="time"
                      value={entryTime}
                      onChange={(e) => setEntryTime(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Exit Time</label>
                    <input
                      type="time"
                      value={exitTime}
                      onChange={(e) => setExitTime(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Condition</label>
                    <input
                      type="text"
                      value={entryCondition}
                      onChange={(e) => setEntryCondition(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingEntry}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0052cc] rounded cursor-pointer"
                  >
                    {savingEntry ? 'Saving...' : 'Add Row'}
                  </button>
                </form>
              )}

              <div className="border-x border-b border-slate-300 overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3">Sl</th>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Entry Time</th>
                      <th className="py-2 px-3">Exit Time</th>
                      <th className="py-2 px-3">Turn No.</th>
                      <th className="py-2 px-3">Working Condition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {permit.entryRegister.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-3 px-3 text-slate-400 text-center">
                          No entries logged yet. Hole watcher maintains this register.
                        </td>
                      </tr>
                    ) : (
                      permit.entryRegister.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5 px-3 font-mono">{idx + 1}</td>
                          <td className="py-1.5 px-3 font-medium">{row.name}</td>
                          <td className="py-1.5 px-3 font-mono">{row.entryTime}</td>
                          <td className="py-1.5 px-3 font-mono">{row.exitTime || '—'}</td>
                          <td className="py-1.5 px-3 font-mono">{row.turnNo}</td>
                          <td className="py-1.5 px-3">{row.condition}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* PTW Renewal Chart */}
          <section className="print-break-inside-avoid">
            <div className="flex items-center justify-between bg-slate-100 border border-slate-300 px-3 py-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                PTW Same-Day Renewal Chart
              </h2>
              {permit.status === 'active' && permit.renewals.length < 10 && (
                <button
                  type="button"
                  onClick={() => setShowRenewalForm((v) => !v)}
                  className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#0052cc] hover:text-[#003e99] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Extend / Renew
                </button>
              )}
            </div>

            {showRenewalForm && (
              <form
                onSubmit={handleAddRenewal}
                className="no-print border-x border-b border-slate-300 bg-blue-50/50 p-3 grid grid-cols-2 sm:grid-cols-5 gap-2 items-end"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">From</label>
                  <input
                    type="time"
                    value={renewalFrom}
                    onChange={(e) => setRenewalFrom(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">To</label>
                  <input
                    type="time"
                    value={renewalTo}
                    onChange={(e) => setRenewalTo(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Authorized By</label>
                  <input
                    type="text"
                    required
                    value={renewalAuth}
                    onChange={(e) => setRenewalAuth(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Received By</label>
                  <input
                    type="text"
                    required
                    value={renewalRecv}
                    onChange={(e) => setRenewalRecv(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingRenewal}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0052cc] rounded cursor-pointer"
                >
                  {savingRenewal ? 'Saving...' : 'Save Renewal'}
                </button>
              </form>
            )}

            <div className="border-x border-b border-slate-300 overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Time From</th>
                    <th className="py-2 px-3">Time To</th>
                    <th className="py-2 px-3">Authorized By</th>
                    <th className="py-2 px-3">Received By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {permit.renewals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-3 px-3 text-slate-400 text-center">
                        No same-day renewals recorded.
                      </td>
                    </tr>
                  ) : (
                    permit.renewals.map((r, i) => (
                      <tr key={i}>
                        <td className="py-1.5 px-3 font-mono">{r.date}</td>
                        <td className="py-1.5 px-3 font-mono">{r.from}</td>
                        <td className="py-1.5 px-3 font-mono">{r.to}</td>
                        <td className="py-1.5 px-3">{r.authorizedBy}</td>
                        <td className="py-1.5 px-3">{r.receivedBy}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Digital Signatures (Issuer & Receiver) */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Digital Signatures — Permit Issuance
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 border-x border-b border-slate-300 text-xs">
              <div className="p-3 border-b sm:border-b-0 sm:border-r border-slate-200 flex flex-col gap-1.5">
                <div className="font-semibold text-slate-600">Issuer Approval Signature</div>
                {permit.specificMeta.signatures?.issuerSignature ? (
                  <img
                    src={permit.specificMeta.signatures.issuerSignature}
                    alt="Issuer signature"
                    className="h-20 w-auto max-w-full object-contain object-left bg-white border border-slate-200 rounded p-1"
                  />
                ) : (
                  <div className="h-20 border border-dashed border-slate-300 rounded flex items-center justify-center text-slate-400 bg-slate-50">
                    No signature recorded
                  </div>
                )}
                <div className="text-slate-900 font-semibold">{permit.issuerName}</div>
                <div className="font-mono text-[11px] text-slate-500">
                  {formatShortDateTime(permit.specificMeta.signatures?.issuerSignedAtIso || permit.issuedAtIso)}
                </div>
              </div>

              <div className="p-3 flex flex-col gap-1.5">
                <div className="font-semibold text-slate-600">Receiver Acceptance Signature</div>
                {permit.specificMeta.signatures?.receiverSignature ? (
                  <img
                    src={permit.specificMeta.signatures.receiverSignature}
                    alt="Receiver signature"
                    className="h-20 w-auto max-w-full object-contain object-left bg-white border border-slate-200 rounded p-1"
                  />
                ) : (
                  <div className="h-20 border border-dashed border-slate-300 rounded flex items-center justify-center text-slate-400 bg-slate-50">
                    No signature recorded
                  </div>
                )}
                <div className="text-slate-900 font-semibold">{permit.receiverName}</div>
                <div className="font-mono text-[11px] text-slate-500">
                  {formatShortDateTime(permit.specificMeta.signatures?.receiverSignedAtIso || permit.issuedAtIso)}
                </div>
              </div>
            </div>
          </section>

          {/* Closure / Handback Block */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Permit Hand Back & Closure
            </h2>
            {permit.closure ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 border-x border-b border-slate-300 text-xs">
                <div className="p-2.5 border-b border-r border-slate-200">
                  <div className="text-slate-500">Closed At</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    {formatShortDateTime(permit.closure.closedAtIso)}
                  </div>
                </div>
                <div className="p-2.5 border-b sm:border-r border-slate-200">
                  <div className="text-slate-500">Handed Back By</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{permit.closure.handedBackBy}</div>
                </div>
                <div className="p-2.5 border-b border-r border-slate-200">
                  <div className="text-slate-500">Closed / Verified By</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{permit.closure.closedBy}</div>
                </div>
                <div className="p-2.5 border-b border-slate-200">
                  <div className="text-slate-500">LOTO Restored</div>
                  <div className="font-semibold uppercase text-slate-900 mt-0.5">
                    {permit.closure.lotoRestored}
                  </div>
                </div>
                {(permit.closure.handedBackSignature || permit.closure.closedBySignature) && (
                  <div className="col-span-2 sm:col-span-4 grid grid-cols-1 sm:grid-cols-2 border-b border-slate-200">
                    <div className="p-2.5 sm:border-r border-slate-200">
                      <div className="text-slate-500 mb-1">Receiver Handback Signature</div>
                      {permit.closure.handedBackSignature ? (
                        <img
                          src={permit.closure.handedBackSignature}
                          alt="Receiver handback signature"
                          className="h-14 w-auto object-contain object-left bg-white border border-slate-200 rounded p-0.5"
                        />
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="text-slate-500 mb-1">Issuer Closure Signature</div>
                      {permit.closure.closedBySignature ? (
                        <img
                          src={permit.closure.closedBySignature}
                          alt="Issuer closure signature"
                          className="h-14 w-auto object-contain object-left bg-white border border-slate-200 rounded p-0.5"
                        />
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </div>
                  </div>
                )}
                <div className="col-span-2 sm:col-span-4 p-2.5">
                  <div className="text-slate-500">Closure Remarks</div>
                  <div className="text-slate-900 mt-0.5">{permit.closure.remarks || '—'}</div>
                </div>
              </div>
            ) : (
              <div className="border-x border-b border-slate-300 p-3 text-xs text-slate-600">
                Permit is currently <strong>OPEN / {derived.toUpperCase()}</strong>. Complete formal handback and supervisor verification to close this permit.
              </div>
            )}
          </section>

          {/* Mandatory Instructions */}
          <section className="print-break-inside-avoid">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 border border-slate-300 px-3 py-1.5">
              Mandatory Instructions for Job Execution In-Charge
            </h2>
            <ul className="border-x border-b border-slate-300 p-3 pl-7 list-disc space-y-1 text-[11px] text-slate-700">
              {meta.mandatoryInstructions.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </section>
        </div>
      </article>

      {/* Lightbox Photo Zoom Modal */}
      {zoomPhoto && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setZoomPhoto(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-white mb-2">
              <span className="text-sm font-semibold">{zoomPhoto.title}</span>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                className="p-1.5 hover:bg-white/10 rounded cursor-pointer"
                aria-label="Close zoom view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={zoomPhoto.url}
              alt={zoomPhoto.title}
              className="w-full max-h-[82vh] object-contain rounded bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
