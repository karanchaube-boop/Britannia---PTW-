import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ClosureDetails,
  EntryRegisterRow,
  PermitEvidence,
  PermitRecord,
  RenewalEntry,
} from '../types/permit';

const PERMITS_COLLECTION = 'permits';

export function subscribeLivePermits(
  onData: (permits: PermitRecord[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, PERMITS_COLLECTION),
    where('permitType', 'in', ['general', 'height', 'hot', 'confined']),
    limit(200),
  );

  let active = true;
  let unsubRef: (() => void) | null = null;
  import('firebase/firestore').then(({ onSnapshot }) => {
    if (!active) return;
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const records: PermitRecord[] = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PermitRecord, 'id'>),
          }))
          .sort((a, b) => (b.issuedAtIso || '').localeCompare(a.issuedAtIso || ''));
        onData(records);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, PERMITS_COLLECTION);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) {
            onError(wrapped);
          }
        }
      },
    );
    unsubRef = unsub;
  });

  return () => {
    active = false;
    if (unsubRef) unsubRef();
  };
}

export async function fetchPermitsByDate(dateKey: string): Promise<PermitRecord[]> {
  try {
    const q = query(
      collection(db, PERMITS_COLLECTION),
      where('permitType', 'in', ['general', 'height', 'hot', 'confined']),
      limit(300),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PermitRecord, 'id'>) }))
      .filter((p) => p.dateKey === dateKey)
      .sort((a, b) => (b.issuedAtIso || '').localeCompare(a.issuedAtIso || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${PERMITS_COLLECTION}?dateKey=${dateKey}`);
  }
}

export async function fetchRecentPermits(maxCount = 250): Promise<PermitRecord[]> {
  try {
    const q = query(
      collection(db, PERMITS_COLLECTION),
      where('permitType', 'in', ['general', 'height', 'hot', 'confined']),
      limit(maxCount),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PermitRecord, 'id'>) }))
      .sort((a, b) => (b.issuedAtIso || '').localeCompare(a.issuedAtIso || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PERMITS_COLLECTION);
  }
}

export interface CreatePermitInput {
  id: string;
  permit: Omit<PermitRecord, 'id' | 'createdAt' | 'updatedAt'>;
  lotoPhoto: { dataUrl: string; sizeBytes: number; fileName: string; capturedAtIso: string };
  areaPhoto: { dataUrl: string; sizeBytes: number; fileName: string; capturedAtIso: string };
}

export async function createPermitWithEvidence(input: CreatePermitInput): Promise<void> {
  const permitRef = doc(db, PERMITS_COLLECTION, input.id);
  const path = `${PERMITS_COLLECTION}/${input.id}`;

  try {
    await setDoc(permitRef, {
      ...input.permit,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Write evidence photos to dedicated subcollection so main permit doc stays compact
  const lotoRef = doc(db, PERMITS_COLLECTION, input.id, 'evidence', 'loto');
  try {
    await setDoc(lotoRef, {
      photoType: 'loto',
      dataUrl: input.lotoPhoto.dataUrl,
      fileName: input.lotoPhoto.fileName,
      sizeBytes: input.lotoPhoto.sizeBytes,
      capturedAtIso: input.lotoPhoto.capturedAtIso,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/evidence/loto`);
  }

  const areaRef = doc(db, PERMITS_COLLECTION, input.id, 'evidence', 'area');
  try {
    await setDoc(areaRef, {
      photoType: 'area',
      dataUrl: input.areaPhoto.dataUrl,
      fileName: input.areaPhoto.fileName,
      sizeBytes: input.areaPhoto.sizeBytes,
      capturedAtIso: input.areaPhoto.capturedAtIso,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/evidence/area`);
  }
}

export async function fetchPermitEvidence(permitId: string): Promise<{
  loto: PermitEvidence | null;
  area: PermitEvidence | null;
}> {
  const basePath = `${PERMITS_COLLECTION}/${permitId}/evidence`;
  try {
    const [lotoSnap, areaSnap] = await Promise.all([
      getDoc(doc(db, basePath, 'loto')),
      getDoc(doc(db, basePath, 'area')),
    ]);
    return {
      loto: lotoSnap.exists() ? (lotoSnap.data() as PermitEvidence) : null,
      area: areaSnap.exists() ? (areaSnap.data() as PermitEvidence) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, basePath);
  }
}

export async function closePermitRecord(permitId: string, closure: ClosureDetails): Promise<void> {
  const ref = doc(db, PERMITS_COLLECTION, permitId);
  try {
    await updateDoc(ref, {
      status: 'closed',
      closure,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PERMITS_COLLECTION}/${permitId}`);
  }
}

export async function renewPermitRecord(
  permitId: string,
  renewals: RenewalEntry[],
  validTo: string,
  validToIso: string,
): Promise<void> {
  const ref = doc(db, PERMITS_COLLECTION, permitId);
  try {
    await updateDoc(ref, {
      renewals: renewals.slice(0, 10),
      validTo,
      validToIso,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PERMITS_COLLECTION}/${permitId}`);
  }
}

export async function updateEntryRegisterRecord(
  permitId: string,
  entryRegister: EntryRegisterRow[],
): Promise<void> {
  const ref = doc(db, PERMITS_COLLECTION, permitId);
  try {
    await updateDoc(ref, {
      entryRegister: entryRegister.slice(0, 15),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PERMITS_COLLECTION}/${permitId}`);
  }
}

export async function deletePermitAsAdmin(permitId: string): Promise<void> {
  const basePath = `${PERMITS_COLLECTION}/${permitId}`;
  try {
    await Promise.all([
      deleteDoc(doc(db, basePath, 'evidence', 'loto')).catch(() => undefined),
      deleteDoc(doc(db, basePath, 'evidence', 'area')).catch(() => undefined),
    ]);
    await deleteDoc(doc(db, PERMITS_COLLECTION, permitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, basePath);
  }
}
