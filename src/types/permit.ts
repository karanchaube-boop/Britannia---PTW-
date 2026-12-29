export type PermitType = 'general' | 'height' | 'hot' | 'confined';
export type PermitStatus = 'active' | 'closed';
export type DerivedStatus = 'active' | 'closed' | 'expired';
export type ShiftCode = 'A' | 'B' | 'C';
export type TriState = 'yes' | 'no' | 'na';

export interface RenewalEntry {
  date: string;
  from: string;
  to: string;
  authorizedBy: string;
  receivedBy: string;
}

export interface EntryRegisterRow {
  name: string;
  entryTime: string;
  exitTime: string;
  turnNo: string;
  condition: string;
  sign: string;
}

export interface IsolationDetails {
  required: boolean;
  electricalSupply: 'none' | 'normal' | 'backup' | 'both';
  fusesPulled: boolean;
  mechanicalBeltsRemoved: boolean;
  mechanicalCouplingLocked: boolean;
  processValvesShut: boolean;
  lineBlindsCount: string;
  lockNumbers: string;
  isolatorName: string;
  equipmentIsolatedConfirmed: boolean;
  checks: Record<string, TriState>;
  others: string;
}

export interface GasTestResult {
  lel: string;
  uel: string;
  oxygen: string;
  toxicNote: string;
  toxicBelowTlv: TriState;
}

export interface FoodSafetyChecks {
  foodItemsNearby: TriState;
  tarpaulinCovered: TriState;
  tarpaulinClean: TriState;
  crossContaminationChance: TriState;
}

export interface CylinderControls {
  used: boolean;
  cylinders: string[];
  flashbackArrestor: TriState;
  uprightChained: TriState;
}

export interface PermitSignatures {
  issuerSignature?: string;
  issuerSignedAtIso?: string;
  receiverSignature?: string;
  receiverSignedAtIso?: string;
}

export interface PermitSpecificMeta {
  // Hot Work
  canDoWithoutFlame?: TriState;
  flameType?: string;
  flammableMaterial?: string;
  sparkProtection?: string;
  windConsidered?: TriState;
  hotItemFreeOfFlammables?: TriState;
  hotSurroundingProtected?: TriState;
  fireWatcherName?: string;
  // Work at Height
  heightEquipmentUsed?: {
    ladder: boolean;
    scaffolding: boolean;
    lifting: boolean;
    others: string;
  };
  scaffoldErectedBy?: string;
  jsaConducted?: TriState;
  jsaTrained?: TriState;
  loneWorkingEnsured?: TriState;
  otherHazards?: string;
  // Confined Space
  confinedSpaceDesc?: string;
  holeWatcherName?: string;
  rescuePlanAttached?: boolean;
  // Cylinder & Safety Controls
  cylinderControls?: CylinderControls;
  // Digital Signatures (Issuer & Receiver)
  signatures?: PermitSignatures;
  // Shared
  gasTest?: GasTestResult;
  foodSafety?: FoodSafetyChecks;
}

export interface ReceiverAck {
  startButtonPressed: TriState;
  fieldInspectionDone: TriState;
  understoodAndFirstAidKnown: boolean;
}

export interface TransitLoto {
  required: boolean;
  lockNumber: string;
  appliedBy: string;
  removedAndEquipmentLock: string;
  removedBy: string;
}

export interface ClosureDetails {
  closedAtIso: string;
  handedBackBy: string;
  closedBy: string;
  lotoRestored: TriState;
  criticalChecksDone: boolean;
  remarks: string;
  handedBackSignature?: string;
  closedBySignature?: string;
}

export interface PermitRecord {
  id: string;
  permitNumber: string;
  permitType: PermitType;
  docId: string;
  status: PermitStatus;
  dateKey: string;
  shift: ShiftCode;
  issuedAtIso: string;
  validFrom: string;
  validTo: string;
  validToIso: string;
  area: string;
  machineId: string;
  description: string;
  workingAgency: string;
  deptInformed: boolean;
  plantOperating: boolean;
  issuerName: string;
  receiverName: string;
  inChargeName: string;
  workers: string[];
  ppeChecks: Record<string, boolean>;
  isolation: IsolationDetails;
  specificChecks: Record<string, TriState>;
  specificMeta: PermitSpecificMeta;
  receiverAck: ReceiverAck;
  transitLoto: TransitLoto;
  hasLotoPhoto: boolean;
  hasAreaPhoto: boolean;
  lotoPhotoMeta: string;
  areaPhotoMeta: string;
  renewals: RenewalEntry[];
  entryRegister: EntryRegisterRow[];
  closure: ClosureDetails | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PermitEvidence {
  photoType: 'loto' | 'area';
  dataUrl: string;
  fileName: string;
  sizeBytes: number;
  capturedAtIso: string;
  createdAt?: unknown;
}

export interface ChecklistItemDef {
  id: string;
  label: string;
  group: string;
  mandatory?: boolean;
}
