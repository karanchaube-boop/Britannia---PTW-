import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Plus,
  Trash2,
  ShieldCheck,
  ArrowUpFromLine,
  Flame,
  Box,
} from 'lucide-react';
import type {
  FoodSafetyChecks,
  GasTestResult,
  PermitEvidence,
  PermitRecord,
  PermitType,
  ShiftCode,
  TriState,
} from '../types/permit';
import {
  COMMON_AREAS,
  COMMON_ISSUERS,
  ENERGY_ISOLATION_ITEMS,
  FLAME_TYPES,
  GAS_CYLINDER_TYPES,
  PERMIT_TYPE_META,
  PPE_BY_TYPE,
  SPECIFIC_CHECKS_BY_TYPE,
  createDefaultIsolationChecks,
  createDefaultPpeChecks,
  createDefaultSpecificChecks,
} from '../data/permitTemplates';
import {
  computeValidToIso,
  detectCurrentShift,
  formatBytes,
  generateDocId,
  generatePermitNumber,
  getShiftTimeRange,
  getTodayKey,
} from '../utils/permitUtils';
import { createPermitWithEvidence } from '../services/permitService';
import { PhotoUploadCard, type UploadedPhotoState } from './PhotoUploadCard';
import { SignaturePad } from './SignaturePad';

interface CreatePermitFormProps {
  initialType?: PermitType;
  existingCount: number;
  onCancel: () => void;
  onCreated: (
    permit: PermitRecord,
    evidence: { loto: PermitEvidence; area: PermitEvidence },
  ) => void;
}

const STEPS = [
  { id: 1, label: 'Permit Type' },
  { id: 2, label: 'Key Details' },
  { id: 3, label: 'PPE & LOTO' },
  { id: 4, label: 'Hazards & Form' },
  { id: 5, label: 'Photos & Submit' },
];

function TriStateToggle({
  value,
  onChange,
}: {
  value: TriState;
  onChange: (next: TriState) => void;
}) {
  return (
    <div className="inline-flex rounded border border-slate-300 overflow-hidden shrink-0">
      {(['yes', 'no', 'na'] as TriState[]).map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`px-2.5 py-1 text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
            value === opt
              ? opt === 'yes'
                ? 'bg-emerald-700 text-white'
                : opt === 'no'
                  ? 'bg-red-700 text-white'
                  : 'bg-slate-600 text-white'
              : 'bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          {opt === 'na' ? 'N/A' : opt}
        </button>
      ))}
    </div>
  );
}

export function CreatePermitForm({
  initialType = 'general',
  existingCount,
  onCancel,
  onCreated,
}: CreatePermitFormProps) {
  const defaultShift = detectCurrentShift();
  const defaultRange = getShiftTimeRange(defaultShift);

  const [step, setStep] = useState(1);
  const [permitType, setPermitType] = useState<PermitType>(initialType);
  const [permitNumber, setPermitNumber] = useState(() => generatePermitNumber(initialType, existingCount));

  // Core metadata
  const [dateKey, setDateKey] = useState(getTodayKey());
  const [shift, setShift] = useState<ShiftCode>(defaultShift);
  const [validFrom, setValidFrom] = useState(defaultRange.from);
  const [validTo, setValidTo] = useState(defaultRange.to);
  const [area, setArea] = useState('');
  const [machineId, setMachineId] = useState('');
  const [description, setDescription] = useState('');
  const [workingAgency, setWorkingAgency] = useState('Internal Maintenance');
  const [deptInformed, setDeptInformed] = useState(true);
  const [plantOperating, setPlantOperating] = useState(true);
  const [issuerName, setIssuerName] = useState(COMMON_ISSUERS[0]);
  const [receiverName, setReceiverName] = useState('');
  const [inChargeName, setInChargeName] = useState('');
  const [workers, setWorkers] = useState<string[]>(['', '']);

  // Dynamic PPE Checklist
  const [ppeChecks, setPpeChecks] = useState<Record<string, boolean>>(() =>
    createDefaultPpeChecks(initialType),
  );

  // Energy Isolation / LOTO
  const [isoRequired, setIsoRequired] = useState(true);
  const [electricalSupply, setElectricalSupply] = useState<'none' | 'normal' | 'backup' | 'both'>('normal');
  const [fusesPulled, setFusesPulled] = useState(false);
  const [mechanicalBeltsRemoved, setMechanicalBeltsRemoved] = useState(false);
  const [mechanicalCouplingLocked, setMechanicalCouplingLocked] = useState(false);
  const [processValvesShut, setProcessValvesShut] = useState(false);
  const [lineBlindsCount, setLineBlindsCount] = useState('');
  const [lockNumbers, setLockNumbers] = useState('');
  const [isolatorName, setIsolatorName] = useState('');
  const [equipmentIsolatedConfirmed, setEquipmentIsolatedConfirmed] = useState(false);
  const [isoChecks, setIsoChecks] = useState<Record<string, TriState>>(() => createDefaultIsolationChecks());
  const [isoOthers, setIsoOthers] = useState('');

  // Form-specific checklists
  const [specificChecks, setSpecificChecks] = useState<Record<string, TriState>>(() =>
    createDefaultSpecificChecks(initialType),
  );

  // Form-specific extra fields
  const [canDoWithoutFlame, setCanDoWithoutFlame] = useState<TriState>('no');
  const [flameType, setFlameType] = useState(FLAME_TYPES[0]);
  const [flammableMaterial, setFlammableMaterial] = useState('');
  const [sparkProtection, setSparkProtection] = useState('');
  const [windConsidered, setWindConsidered] = useState<TriState>('yes');
  const [hotItemFreeOfFlammables, setHotItemFreeOfFlammables] = useState<TriState>('yes');
  const [hotSurroundingProtected, setHotSurroundingProtected] = useState<TriState>('yes');
  const [fireWatcherName, setFireWatcherName] = useState('');

  const [heightEquip, setHeightEquip] = useState({
    ladder: false,
    scaffolding: false,
    lifting: false,
    others: '',
  });
  const [scaffoldErectedBy, setScaffoldErectedBy] = useState('');
  const [jsaConducted, setJsaConducted] = useState<TriState>('yes');
  const [jsaTrained, setJsaTrained] = useState<TriState>('yes');
  const [loneWorkingEnsured, setLoneWorkingEnsured] = useState<TriState>('yes');
  const [otherHazards, setOtherHazards] = useState('');

  const [confinedSpaceDesc, setConfinedSpaceDesc] = useState('');
  const [holeWatcherName, setHoleWatcherName] = useState('');
  const [rescuePlanAttached, setRescuePlanAttached] = useState(false);

  const [gasTest, setGasTest] = useState<GasTestResult>({
    lel: '0',
    uel: '0',
    oxygen: '20.9',
    toxicNote: '',
    toxicBelowTlv: 'yes',
  });

  const [foodSafety, setFoodSafety] = useState<FoodSafetyChecks>({
    foodItemsNearby: 'no',
    tarpaulinCovered: 'na',
    tarpaulinClean: 'na',
    crossContaminationChance: 'no',
  });

  // Cylinder & Safety Controls
  const [cylindersUsed, setCylindersUsed] = useState(initialType === 'hot');
  const [selectedCylinders, setSelectedCylinders] = useState<string[]>([]);
  const [flashbackArrestor, setFlashbackArrestor] = useState<TriState>('yes');
  const [uprightChained, setUprightChained] = useState<TriState>('yes');

  // Receiver & Transit LOTO
  const [startButtonPressed, setStartButtonPressed] = useState<TriState>('yes');
  const [fieldInspectionDone, setFieldInspectionDone] = useState<TriState>('yes');
  const [understoodAndFirstAidKnown, setUnderstoodAndFirstAidKnown] = useState(true);

  const [transitRequired, setTransitRequired] = useState(false);
  const [transitLockNumber, setTransitLockNumber] = useState('');
  const [transitAppliedBy, setTransitAppliedBy] = useState('');
  const [transitRemovedLock, setTransitRemovedLock] = useState('');
  const [transitRemovedBy, setTransitRemovedBy] = useState('');

  // Mandatory Photo Evidence
  const [lotoPhoto, setLotoPhoto] = useState<UploadedPhotoState | null>(null);
  const [areaPhoto, setAreaPhoto] = useState<UploadedPhotoState | null>(null);

  // Mandatory Digital Signatures (Issuer & Receiver)
  const [issuerSignature, setIssuerSignature] = useState<string | null>(null);
  const [receiverSignature, setReceiverSignature] = useState<string | null>(null);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const meta = PERMIT_TYPE_META[permitType];
  const ppeItems = PPE_BY_TYPE[permitType];
  const specificItems = SPECIFIC_CHECKS_BY_TYPE[permitType];

  const groupedPpe = useMemo(() => {
    const groups: Record<string, typeof ppeItems> = {};
    for (const item of ppeItems) {
      groups[item.group] = groups[item.group] || [];
      groups[item.group].push(item);
    }
    return groups;
  }, [ppeItems]);

  const groupedSpecific = useMemo(() => {
    const groups: Record<string, typeof specificItems> = {};
    for (const item of specificItems) {
      groups[item.group] = groups[item.group] || [];
      groups[item.group].push(item);
    }
    return groups;
  }, [specificItems]);

  const mandatoryPpeCount = ppeItems.filter((i) => i.mandatory).length;
  const mandatoryPpeChecked = ppeItems.filter((i) => i.mandatory && ppeChecks[i.id]).length;

  function handleSelectType(nextType: PermitType) {
    setPermitType(nextType);
    setPermitNumber(generatePermitNumber(nextType, existingCount));
    setPpeChecks(createDefaultPpeChecks(nextType));
    setSpecificChecks(createDefaultSpecificChecks(nextType));
    setCylindersUsed(nextType === 'hot');
    setValidationError(null);
  }

  function handleShiftChange(nextShift: ShiftCode) {
    setShift(nextShift);
    const range = getShiftTimeRange(nextShift);
    setValidFrom(range.from);
    setValidTo(range.to);
  }

  function checkAllMandatoryPpe() {
    setPpeChecks((prev) => {
      const next = { ...prev };
      for (const item of ppeItems) {
        if (item.mandatory) next[item.id] = true;
      }
      return next;
    });
  }

  function validateStep(targetStep: number): string | null {
    if (targetStep === 2) {
      if (!area.trim() || area.trim().length < 2) return 'Please enter the Location / Area of work.';
      if (!machineId.trim()) return 'Machine Number / Equipment ID is mandatory.';
      if (!description.trim() || description.trim().length < 3) return 'Please enter a short work description.';
      if (!issuerName.trim() || issuerName.trim().length < 2) return 'Permit Issuer Name is required.';
      if (!receiverName.trim() || receiverName.trim().length < 2) return 'Permit Receiver Name is required.';
    }
    if (targetStep === 3) {
      if (mandatoryPpeChecked < mandatoryPpeCount) {
        return `Please confirm all ${mandatoryPpeCount} mandatory PPE checklist items (${mandatoryPpeChecked}/${mandatoryPpeCount} checked).`;
      }
    }
    if (targetStep === 4) {
      if (permitType === 'hot' && canDoWithoutFlame === 'yes') {
        return 'Hot Work cannot proceed if the job can be done in an area without a flame.';
      }
      if (permitType === 'hot' && !fireWatcherName.trim()) {
        return 'Fire Watcher Name is required for Hot Work permits.';
      }
      if (permitType === 'confined') {
        if (!holeWatcherName.trim()) return 'Mandatory Hole Watcher / Observer Name is required for Confined Space.';
        const o2 = parseFloat(gasTest.oxygen);
        if (Number.isNaN(o2) || o2 < 20.5 || o2 > 23.0) {
          return 'Confined Space Oxygen (O2%) must be between 20.5% and 23.0% before entry.';
        }
      }
    }
    if (targetStep === 5) {
      if (!lotoPhoto) return 'LOTO (Lockout/Tagout) Photo Evidence is mandatory.';
      if (!areaPhoto) return 'Work Area Condition Photo Evidence is mandatory.';
      if (!understoodAndFirstAidKnown) {
        return 'Receiver must acknowledge safety precautions and nearest First Aid location.';
      }
      if (!issuerSignature) return 'Permit Issuer digital signature is mandatory.';
      if (!receiverSignature) return 'Permit Receiver digital signature is mandatory.';
    }
    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (const s of [2, 3, 4, 5]) {
      const err = validateStep(s);
      if (err) {
        setStep(s);
        setValidationError(err);
        return;
      }
    }
    if (!lotoPhoto || !areaPhoto) return;

    setSubmitting(true);
    setValidationError(null);
    const id = generateDocId();
    const nowIso = new Date().toISOString();
    const validToIso = computeValidToIso(dateKey, validFrom, validTo);
    const cleanWorkers = workers.map((w) => w.trim()).filter(Boolean).slice(0, 6);

    const permitPayload: Omit<PermitRecord, 'id' | 'createdAt' | 'updatedAt'> = {
      permitNumber: permitNumber.trim().toUpperCase().replace(/[^A-Z0-9/\-]/g, '-').slice(0, 40),
      permitType,
      docId: meta.docId,
      status: 'active',
      dateKey,
      shift,
      issuedAtIso: nowIso,
      validFrom,
      validTo,
      validToIso,
      area: area.trim().slice(0, 120),
      machineId: machineId.trim().slice(0, 80),
      description: description.trim().slice(0, 800),
      workingAgency: workingAgency.trim().slice(0, 120),
      deptInformed,
      plantOperating,
      issuerName: issuerName.trim().slice(0, 100),
      receiverName: receiverName.trim().slice(0, 100),
      inChargeName: inChargeName.trim().slice(0, 100),
      workers: cleanWorkers,
      ppeChecks,
      isolation: {
        required: isoRequired,
        electricalSupply,
        fusesPulled,
        mechanicalBeltsRemoved,
        mechanicalCouplingLocked,
        processValvesShut,
        lineBlindsCount: lineBlindsCount.trim().slice(0, 40),
        lockNumbers: lockNumbers.trim().slice(0, 120),
        isolatorName: isolatorName.trim().slice(0, 100),
        equipmentIsolatedConfirmed,
        checks: isoChecks,
        others: isoOthers.trim().slice(0, 200),
      },
      specificChecks,
      specificMeta: {
        ...(permitType === 'hot'
          ? {
              canDoWithoutFlame,
              flameType,
              flammableMaterial: flammableMaterial.trim().slice(0, 200),
              sparkProtection: sparkProtection.trim().slice(0, 300),
              windConsidered,
              hotItemFreeOfFlammables,
              hotSurroundingProtected,
              fireWatcherName: fireWatcherName.trim().slice(0, 100),
              gasTest,
              foodSafety,
            }
          : {}),
        ...(permitType === 'height'
          ? {
              heightEquipmentUsed: heightEquip,
              scaffoldErectedBy: scaffoldErectedBy.trim().slice(0, 100),
              jsaConducted,
              jsaTrained,
              loneWorkingEnsured,
              otherHazards: otherHazards.trim().slice(0, 300),
              foodSafety,
            }
          : {}),
        ...(permitType === 'confined'
          ? {
              confinedSpaceDesc: confinedSpaceDesc.trim().slice(0, 250),
              holeWatcherName: holeWatcherName.trim().slice(0, 100),
              rescuePlanAttached,
              gasTest,
            }
          : {}),
        ...(permitType === 'general'
          ? {
              foodSafety,
            }
          : {}),
        ...(cylindersUsed
          ? {
              cylinderControls: {
                used: true,
                cylinders: selectedCylinders,
                flashbackArrestor,
                uprightChained,
              },
            }
          : {}),
        signatures: {
          ...(issuerSignature ? { issuerSignature } : {}),
          issuerSignedAtIso: nowIso,
          ...(receiverSignature ? { receiverSignature } : {}),
          receiverSignedAtIso: nowIso,
        },
      },
      receiverAck: {
        startButtonPressed,
        fieldInspectionDone,
        understoodAndFirstAidKnown,
      },
      transitLoto: {
        required: transitRequired,
        lockNumber: transitLockNumber.trim().slice(0, 60),
        appliedBy: transitAppliedBy.trim().slice(0, 100),
        removedAndEquipmentLock: transitRemovedLock.trim().slice(0, 60),
        removedBy: transitRemovedBy.trim().slice(0, 100),
      },
      hasLotoPhoto: true,
      hasAreaPhoto: true,
      lotoPhotoMeta: `${formatBytes(lotoPhoto.sizeBytes)} · ${lotoPhoto.fileName.slice(0, 60)}`,
      areaPhotoMeta: `${formatBytes(areaPhoto.sizeBytes)} · ${areaPhoto.fileName.slice(0, 60)}`,
      renewals: [],
      entryRegister: [],
      closure: null,
    };

    try {
      await createPermitWithEvidence({
        id,
        permit: permitPayload,
        lotoPhoto,
        areaPhoto,
      });
      onCreated(
        { id, ...permitPayload },
        {
          loto: { photoType: 'loto', ...lotoPhoto },
          area: { photoType: 'area', ...areaPhoto },
        },
      );
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Failed to save permit to cloud database.');
      setSubmitting(false);
    }
  }

  const o2Num = parseFloat(gasTest.oxygen);
  const o2OutOfRange = permitType === 'confined' && (Number.isNaN(o2Num) || o2Num < 20.5 || o2Num > 23.0);

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6">
      {/* Form Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold font-display text-slate-900">Create New Permit to Work</h1>
          <p className="text-xs font-mono text-slate-500 mt-1">
            {meta.docId} · Rev {meta.revision} · Permit No. {permitNumber}
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[460px] gap-2">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) {
                    setStep(s.id);
                    setValidationError(null);
                  }
                }}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0052cc] text-white'
                    : done
                      ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'text-slate-500'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-mono ${
                    active
                      ? 'bg-white/20 text-white'
                      : done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : s.id}
                </span>
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Step Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-6">
        {/* STEP 1: PERMIT TYPE */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900">Select Permit Type</h2>
              <p className="text-sm text-slate-600 mt-1">
                Selecting a permit automatically loads its official EHS form fields, mandatory PPE checklist, and safety controls.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(['general', 'height', 'hot', 'confined'] as PermitType[]).map((type) => {
                const tMeta = PERMIT_TYPE_META[type];
                const selected = permitType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSelectType(type)}
                    className={`text-left p-5 rounded-lg border transition-all cursor-pointer flex flex-col gap-2.5 ${
                      selected
                        ? 'border-[#0052cc] bg-blue-50/50 ring-2 ring-[#0052cc]/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {type === 'general' && <ShieldCheck className="w-5 h-5 text-[#0052cc]" />}
                        {type === 'height' && <ArrowUpFromLine className="w-5 h-5 text-amber-600" />}
                        {type === 'hot' && <Flame className="w-5 h-5 text-red-600" />}
                        {type === 'confined' && <Box className="w-5 h-5 text-orange-800" />}
                        <span className="text-base font-bold font-display text-slate-900">
                          {tMeta.title}
                        </span>
                      </div>
                      {selected && <CheckCircle2 className="w-5 h-5 text-[#0052cc] shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{tMeta.summary}</p>
                    <div className="text-[11px] font-mono text-slate-500 pt-1">
                      {tMeta.docId} · Rev {tMeta.revision} · {PPE_BY_TYPE[type].filter((i) => i.mandatory).length} mandatory PPE
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-md p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Key Rule ({meta.shortTitle}):</strong> {meta.warningNote}
              </span>
            </div>
          </div>
        )}

        {/* STEP 2: KEY DETAILS */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900">
                Section A: General Permit Details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {meta.formHeading} · {meta.docId}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Permit Number (Auto)
                </label>
                <input
                  type="text"
                  value={permitNumber}
                  onChange={(e) => setPermitNumber(e.target.value)}
                  maxLength={40}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date of Issue *
                </label>
                <input
                  type="date"
                  required
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shift *
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['A', 'B', 'C'] as ShiftCode[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleShiftChange(s)}
                      className={`py-2 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                        shift === s
                          ? 'bg-[#0052cc] text-white border-[#0052cc]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      Shift {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Valid From</label>
                <input
                  type="time"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Valid To</label>
                <input
                  type="time"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
              <div className="col-span-2 flex flex-wrap items-end gap-4 pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deptInformed}
                    onChange={(e) => setDeptInformed(e.target.checked)}
                    className="w-4 h-4 accent-[#0052cc]"
                  />
                  Concerned dept informed
                </label>
                {permitType === 'confined' && (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plantOperating}
                      onChange={(e) => setPlantOperating(e.target.checked)}
                      className="w-4 h-4 accent-[#0052cc]"
                    />
                    Plant currently operating
                  </label>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location / Area of Work *
                </label>
                <input
                  type="text"
                  list="area-options"
                  placeholder="e.g., Packaging Line 1, Boiler Area"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  maxLength={120}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
                <datalist id="area-options">
                  {COMMON_AREAS.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Machine Number / Equipment ID *
                </label>
                <input
                  type="text"
                  placeholder="e.g., PKG-L1-SEAL-04, BLR-02"
                  value={machineId}
                  onChange={(e) => setMachineId(e.target.value)}
                  maxLength={80}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {permitType === 'height' ? 'Purpose of Working at Height *' : 'Work Description *'}
              </label>
              <textarea
                rows={3}
                placeholder="Describe exact task, tools used, and target assembly..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={800}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Permit Issuer Name *
                </label>
                <input
                  type="text"
                  list="issuer-options"
                  value={issuerName}
                  onChange={(e) => setIssuerName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
                <datalist id="issuer-options">
                  {COMMON_ISSUERS.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Permit Receiver Name (Technician / Lead) *
                </label>
                <input
                  type="text"
                  placeholder="Enter receiver full name"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Working Agency / Contractor
                </label>
                <input
                  type="text"
                  value={workingAgency}
                  onChange={(e) => setWorkingAgency(e.target.value)}
                  maxLength={120}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Execution In-Charge / Supervisor
                </label>
                <input
                  type="text"
                  placeholder="Supervisor overseeing work"
                  value={inChargeName}
                  onChange={(e) => setInChargeName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                />
              </div>
            </div>

            {/* Personnel List (up to 6 per physical form) */}
            <div className="pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <label className="text-xs font-semibold text-slate-700">
                  Authorized Working Personnel (up to 6)
                </label>
                {workers.length < 6 && (
                  <button
                    type="button"
                    onClick={() => setWorkers((w) => [...w, ''])}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0052cc] hover:text-[#003e99] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Person
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {workers.map((name, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400 w-5">{idx + 1}.</span>
                    <input
                      type="text"
                      placeholder={`Worker ${idx + 1} name`}
                      value={name}
                      onChange={(e) => {
                        const next = [...workers];
                        next[idx] = e.target.value;
                        setWorkers(next);
                      }}
                      maxLength={80}
                      className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                    />
                    {workers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setWorkers((w) => w.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label="Remove worker"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: SMART PPE CHECKLIST & ENERGY ISOLATION */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold font-display text-slate-900">
                    Smart PPE Checklist — {meta.shortTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    Mandatory verified: {mandatoryPpeChecked} / {mandatoryPpeCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={checkAllMandatoryPpe}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0052cc] bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Verify All Mandatory
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {Object.entries(groupedPpe).map(([groupName, items]) => (
                  <div key={groupName} className="border border-slate-200 rounded-md overflow-hidden">
                    <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      {groupName}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-slate-100 p-2 gap-1">
                      {items.map((item) => (
                        <label
                          key={item.id}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded cursor-pointer transition-colors ${
                            ppeChecks[item.id] ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(ppeChecks[item.id])}
                            onChange={(e) =>
                              setPpeChecks((prev) => ({ ...prev, [item.id]: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#0052cc] shrink-0"
                          />
                          <span className="text-sm text-slate-800 flex-1">
                            {item.label}
                            {item.mandatory && <span className="text-red-600 font-bold ml-1">*</span>}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Energy Isolation / LOTO Section (From all 4 forms) */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold font-display text-slate-900">
                    Energy Isolation & LOTO Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Engineering Team verifies electrical, mechanical, and process isolation prior to work.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isoRequired}
                    onChange={(e) => setIsoRequired(e.target.checked)}
                    className="w-4 h-4 accent-[#0052cc]"
                  />
                  Isolation / LOTO Required
                </label>
              </div>

              {isoRequired && (
                <div className="space-y-4">
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                    {ENERGY_ISOLATION_ITEMS.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3"
                      >
                        <span className="text-xs sm:text-sm text-slate-800">
                          <span className="font-mono text-slate-400 mr-1.5">{idx + 1}.</span>
                          {item.label}
                        </span>
                        <TriStateToggle
                          value={isoChecks[item.id] || 'na'}
                          onChange={(next) => setIsoChecks((prev) => ({ ...prev, [item.id]: next }))}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Electrical Supply Isolated
                      </label>
                      <select
                        value={electricalSupply}
                        onChange={(e) =>
                          setElectricalSupply(e.target.value as 'none' | 'normal' | 'backup' | 'both')
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                      >
                        <option value="normal">Normal Supply</option>
                        <option value="backup">Back Up Supply</option>
                        <option value="both">Normal + Back Up</option>
                        <option value="none">Not Applicable</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        LOTO Lock Number(s)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., LOTO-14, LOTO-18"
                        value={lockNumbers}
                        onChange={(e) => setLockNumbers(e.target.value)}
                        maxLength={120}
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Isolator's Name
                      </label>
                      <input
                        type="text"
                        placeholder="Authorized electrician / eng."
                        value={isolatorName}
                        onChange={(e) => setIsolatorName(e.target.value)}
                        maxLength={100}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                      />
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={equipmentIsolatedConfirmed}
                          onChange={(e) => setEquipmentIsolatedConfirmed(e.target.checked)}
                          className="w-4 h-4 accent-emerald-700"
                        />
                        Zero energy isolated confirmed
                      </label>
                    </div>
                  </div>

                  {permitType === 'confined' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={fusesPulled}
                          onChange={(e) => setFusesPulled(e.target.checked)}
                          className="w-4 h-4 accent-[#0052cc]"
                        />
                        Fuses pulled
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mechanicalBeltsRemoved}
                          onChange={(e) => setMechanicalBeltsRemoved(e.target.checked)}
                          className="w-4 h-4 accent-[#0052cc]"
                        />
                        Belts removed
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mechanicalCouplingLocked}
                          onChange={(e) => setMechanicalCouplingLocked(e.target.checked)}
                          className="w-4 h-4 accent-[#0052cc]"
                        />
                        Coupling disengaged
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={processValvesShut}
                          onChange={(e) => setProcessValvesShut(e.target.checked)}
                          className="w-4 h-4 accent-[#0052cc]"
                        />
                        Line blinded / DBB
                      </label>
                      <div className="col-span-2 sm:col-span-4">
                        <input
                          type="text"
                          placeholder="No. of line blinds applied / orifice details"
                          value={lineBlindsCount}
                          onChange={(e) => setLineBlindsCount(e.target.value)}
                          maxLength={40}
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Other isolation notes (optional)"
                    value={isoOthers}
                    onChange={(e) => setIsoOthers(e.target.value)}
                    maxLength={200}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: PERMIT-SPECIFIC HAZARDS, PRECAUTIONS & GAS TEST */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900">
                {meta.shortTitle} Specific Controls & Checklists
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Matching physical form {meta.docId} (Rev {meta.revision}).
              </p>
            </div>

            {/* HOT WORK EXTRAS */}
            {permitType === 'hot' && (
              <div className="space-y-4 bg-red-50/40 border border-red-200 rounded-md p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-800">
                      Can job be done in an area without a flame?
                    </span>
                    <TriStateToggle value={canDoWithoutFlame} onChange={setCanDoWithoutFlame} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Type of Flame / Spark Source *
                    </label>
                    <select
                      value={flameType}
                      onChange={(e) => setFlameType(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {FLAME_TYPES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Fire Watcher Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Dedicated fire watcher on-site"
                      value={fireWatcherName}
                      onChange={(e) => setFireWatcherName(e.target.value)}
                      maxLength={100}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-800">
                      Wind direction considered?
                    </span>
                    <TriStateToggle value={windConsidered} onChange={setWindConsidered} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-red-200/70">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Flammable Material Present (if any)
                    </label>
                    <input
                      type="text"
                      placeholder="Specify or write None"
                      value={flammableMaterial}
                      onChange={(e) => setFlammableMaterial(e.target.value)}
                      maxLength={200}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Spark Fall Protection Provisions
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Fire blanket, wet tarpaulin"
                      value={sparkProtection}
                      onChange={(e) => setSparkProtection(e.target.value)}
                      maxLength={300}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-red-200/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-800">
                      Item exposed to heat free of flammables?
                    </span>
                    <TriStateToggle
                      value={hotItemFreeOfFlammables}
                      onChange={setHotItemFreeOfFlammables}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-800">
                      Surrounding area now protected?
                    </span>
                    <TriStateToggle
                      value={hotSurroundingProtected}
                      onChange={setHotSurroundingProtected}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-red-200/70">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Gas Test: LEL Value (%)
                    </label>
                    <input
                      type="text"
                      placeholder="0"
                      value={gasTest.lel}
                      onChange={(e) => setGasTest((g) => ({ ...g, lel: e.target.value }))}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Gas Test: UEL Value (%)
                    </label>
                    <input
                      type="text"
                      placeholder="0"
                      value={gasTest.uel}
                      onChange={(e) => setGasTest((g) => ({ ...g, uel: e.target.value }))}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* WORK AT HEIGHT EXTRAS */}
            {permitType === 'height' && (
              <div className="space-y-4 bg-amber-50/50 border border-amber-200 rounded-md p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-center justify-between gap-2 bg-white border border-amber-200 rounded p-2.5">
                    <span className="text-xs font-semibold text-slate-800">JSA Conducted?</span>
                    <TriStateToggle value={jsaConducted} onChange={setJsaConducted} />
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-white border border-amber-200 rounded p-2.5">
                    <span className="text-xs font-semibold text-slate-800">JSA Training Given?</span>
                    <TriStateToggle value={jsaTrained} onChange={setJsaTrained} />
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-white border border-amber-200 rounded p-2.5">
                    <span className="text-xs font-semibold text-slate-800">No Lone Working?</span>
                    <TriStateToggle value={loneWorkingEnsured} onChange={setLoneWorkingEnsured} />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Section D: Access / Lifting Equipment Involved
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={heightEquip.ladder}
                        onChange={(e) => setHeightEquip((h) => ({ ...h, ladder: e.target.checked }))}
                        className="w-4 h-4 accent-[#0052cc]"
                      />
                      Ladder
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={heightEquip.scaffolding}
                        onChange={(e) =>
                          setHeightEquip((h) => ({ ...h, scaffolding: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#0052cc]"
                      />
                      Scaffolding
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={heightEquip.lifting}
                        onChange={(e) => setHeightEquip((h) => ({ ...h, lifting: e.target.checked }))}
                        className="w-4 h-4 accent-[#0052cc]"
                      />
                      Lifting Equipment
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <input
                      type="text"
                      placeholder="Scaffold Erected By (if applicable)"
                      value={scaffoldErectedBy}
                      onChange={(e) => setScaffoldErectedBy(e.target.value)}
                      maxLength={100}
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      placeholder="Other hazards not listed (if any)"
                      value={otherHazards}
                      onChange={(e) => setOtherHazards(e.target.value)}
                      maxLength={300}
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* CONFINED SPACE EXTRAS */}
            {permitType === 'confined' && (
              <div className="space-y-4 bg-orange-50/50 border border-orange-200 rounded-md p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Confined Space to be Entered (Precisely what & where)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Flour Silo #2 Top Manhole"
                      value={confinedSpaceDesc}
                      onChange={(e) => setConfinedSpaceDesc(e.target.value)}
                      maxLength={250}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Manhole / Hole Watcher Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Mandatory standby observer"
                      value={holeWatcherName}
                      onChange={(e) => setHoleWatcherName(e.target.value)}
                      maxLength={100}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>

                {/* Mandatory Gas Test Table */}
                <div className="bg-white border border-orange-200 rounded-md p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900">
                      Item 10: Mandatory Gas Test Readings
                    </h4>
                    <span
                      className={`text-xs font-semibold ${
                        o2OutOfRange ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {o2OutOfRange ? 'O2% Out of Safe Range (20.5–23.0%)' : 'O2% Safe Range OK'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Oxygen (O2 %) — 20.5 to 23.0 *
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={gasTest.oxygen}
                        onChange={(e) => setGasTest((g) => ({ ...g, oxygen: e.target.value }))}
                        className={`w-full px-3 py-1.5 text-sm font-mono border rounded-md ${
                          o2OutOfRange ? 'border-red-500 bg-red-50' : 'border-slate-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Combustibles (% LEL)
                      </label>
                      <input
                        type="text"
                        placeholder="0%"
                        value={gasTest.lel}
                        onChange={(e) => setGasTest((g) => ({ ...g, lel: e.target.value }))}
                        className="w-full px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Toxic Gas &lt; TLV (per MSDS)?
                      </label>
                      <div className="flex items-center gap-2 pt-0.5">
                        <TriStateToggle
                          value={gasTest.toxicBelowTlv}
                          onChange={(next) => setGasTest((g) => ({ ...g, toxicBelowTlv: next }))}
                        />
                      </div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rescuePlanAttached}
                      onChange={(e) => setRescuePlanAttached(e.target.checked)}
                      className="w-4 h-4 accent-[#0052cc]"
                    />
                    Confined Space Rescue Plan prepared, attached, and briefed to team & hole watcher
                  </label>
                </div>
              </div>
            )}

            {/* Cylinder & Safety Controls */}
            <div className="border border-slate-200 rounded-md p-4 space-y-3 bg-slate-50/50">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cylindersUsed}
                  onChange={(e) => setCylindersUsed(e.target.checked)}
                  className="w-4 h-4 accent-[#0052cc]"
                />
                Gas Cylinders Used (Cylinder & Safety Controls)
              </label>

              {cylindersUsed && (
                <div className="space-y-3 pt-1">
                  <div>
                    <div className="text-xs font-semibold text-slate-700 mb-2">
                      Select Gas Cylinder(s)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {GAS_CYLINDER_TYPES.map((cyl) => {
                        const checked = selectedCylinders.includes(cyl);
                        return (
                          <label
                            key={cyl}
                            className={`flex items-center gap-2 px-3 py-2 rounded border text-xs font-medium cursor-pointer transition-colors ${
                              checked
                                ? 'bg-blue-50 border-[#0052cc] text-slate-900'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                setSelectedCylinders((prev) =>
                                  e.target.checked
                                    ? [...prev, cyl]
                                    : prev.filter((item) => item !== cyl),
                                );
                              }}
                              className="w-3.5 h-3.5 accent-[#0052cc]"
                            />
                            {cyl}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded p-2.5">
                      <span className="text-xs font-semibold text-slate-800">
                        Flashback Arrestor Installed?
                      </span>
                      <TriStateToggle value={flashbackArrestor} onChange={setFlashbackArrestor} />
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded p-2.5">
                      <span className="text-xs font-semibold text-slate-800">
                        Cylinders Upright & Chained?
                      </span>
                      <TriStateToggle value={uprightChained} onChange={setUprightChained} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Specific Checklists Grouped by Form Section */}
            <div className="space-y-4">
              {Object.entries(groupedSpecific).map(([groupName, items]) => (
                <div key={groupName} className="border border-slate-200 rounded-md overflow-hidden">
                  <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    {groupName}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <span className="text-xs sm:text-sm text-slate-800">{item.label}</span>
                        <TriStateToggle
                          value={specificChecks[item.id] || 'na'}
                          onChange={(next) =>
                            setSpecificChecks((prev) => ({ ...prev, [item.id]: next }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Food Safety Related Checks (Present on General, Height, Hot) */}
            {permitType !== 'confined' && (
              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="bg-slate-50 px-3.5 py-2 border-b border-slate-200 text-xs font-semibold text-slate-700">
                  Food Safety Related Checks
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5">
                    <span className="text-xs sm:text-sm text-slate-800">
                      1. Any ingredients or food items stored nearby?
                    </span>
                    <TriStateToggle
                      value={foodSafety.foodItemsNearby}
                      onChange={(next) =>
                        setFoodSafety((f) => ({ ...f, foodItemsNearby: next }))
                      }
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5">
                    <span className="text-xs sm:text-sm text-slate-800">
                      2. Area covered or barricaded by tarpaulin / covering cloth?
                    </span>
                    <TriStateToggle
                      value={foodSafety.tarpaulinCovered}
                      onChange={(next) =>
                        setFoodSafety((f) => ({ ...f, tarpaulinCovered: next }))
                      }
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5">
                    <span className="text-xs sm:text-sm text-slate-800">
                      3. Is tarpaulin or covering material clean?
                    </span>
                    <TriStateToggle
                      value={foodSafety.tarpaulinClean}
                      onChange={(next) => setFoodSafety((f) => ({ ...f, tarpaulinClean: next }))}
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5">
                    <span className="text-xs sm:text-sm text-slate-800">
                      4. Any other chance of cross-contamination?
                    </span>
                    <TriStateToggle
                      value={foodSafety.crossContaminationChance}
                      onChange={(next) =>
                        setFoodSafety((f) => ({ ...f, crossContaminationChance: next }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 5: MANDATORY PHOTO EVIDENCE, RECEIVER ACK & SUBMIT */}
        {step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900">
                Mandatory Photo Evidence & Sign-Off
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Attach both Lockout/Tagout (LOTO) and pre-work area condition photos before issuing the permit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <PhotoUploadCard
                title="LOTO (Lockout / Tagout) Photo"
                description="Photo showing applied padlock, danger tag, and isolated breaker/valve."
                value={lotoPhoto}
                onChange={setLotoPhoto}
              />
              <PhotoUploadCard
                title="Work Area Condition Photo"
                description="Pre-work site condition showing barricading, cleanliness, and surroundings."
                value={areaPhoto}
                onChange={setAreaPhoto}
              />
            </div>

            {/* Receiver Responsibility */}
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Receiver Responsibility & Field Inspection
              </h3>
              <div className="divide-y divide-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2">
                  <span className="text-xs sm:text-sm text-slate-700">
                    Have you pressed the start button to verify zero energy?
                  </span>
                  <TriStateToggle value={startButtonPressed} onChange={setStartButtonPressed} />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2">
                  <span className="text-xs sm:text-sm text-slate-700">
                    Plant / equipment field inspection carried out by receiver?
                  </span>
                  <TriStateToggle value={fieldInspectionDone} onChange={setFieldInspectionDone} />
                </div>
              </div>
              <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={understoodAndFirstAidKnown}
                  onChange={(e) => setUnderstoodAndFirstAidKnown(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0052cc]"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  I have read this permit, understand all safety precautions, and know the location of the nearest First Aid station.
                </span>
              </label>
            </div>

            {/* Mandatory Digital Signatures (Issuer & Receiver) */}
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Digital Signatures (Issuer & Receiver)
                </h3>
                <p className="text-xs text-slate-500">
                  Both Permit Issuer and Permit Receiver must sign below. Signatures are saved and embedded directly into the A4 PDF.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SignaturePad
                  label="Permit Issuer Signature"
                  signerName={issuerName || 'Issuer'}
                  value={issuerSignature}
                  onChange={setIssuerSignature}
                />
                <SignaturePad
                  label="Permit Receiver Signature"
                  signerName={receiverName || 'Receiver'}
                  value={receiverSignature}
                  onChange={setReceiverSignature}
                />
              </div>
            </div>

            {/* Optional Transit LOTO */}
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={transitRequired}
                  onChange={(e) => setTransitRequired(e.target.checked)}
                  className="w-4 h-4 accent-[#0052cc]"
                />
                Transit LOTO Required (Optional)
              </label>
              {transitRequired && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <input
                    type="text"
                    placeholder="Transit LOTO Lock Number"
                    value={transitLockNumber}
                    onChange={(e) => setTransitLockNumber(e.target.value)}
                    maxLength={60}
                    className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    placeholder="Transit LOTO Applied By"
                    value={transitAppliedBy}
                    onChange={(e) => setTransitAppliedBy(e.target.value)}
                    maxLength={100}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    placeholder="Equipment LOTO Lock No. (after removal)"
                    value={transitRemovedLock}
                    onChange={(e) => setTransitRemovedLock(e.target.value)}
                    maxLength={60}
                    className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    placeholder="Equipment LOTO Applied By"
                    value={transitRemovedBy}
                    onChange={(e) => setTransitRemovedBy(e.target.value)}
                    maxLength={100}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Inline Validation Error */}
        {validationError && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-md p-3.5 text-xs text-red-800">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span className="font-medium">{validationError}</span>
          </div>
        )}

        {/* Step Navigation */}
        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setStep((s) => s - 1);
                setValidationError(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#0052cc] hover:bg-[#003e99] rounded-md transition-colors cursor-pointer"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Saving Permit...' : 'Issue & Save Permit'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
