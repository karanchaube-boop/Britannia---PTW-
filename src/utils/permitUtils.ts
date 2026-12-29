import { format, parseISO } from 'date-fns';
import type { DerivedStatus, PermitRecord, PermitType, ShiftCode } from '../types/permit';
import { PERMIT_TYPE_META } from '../data/permitTemplates';

export function detectCurrentShift(date = new Date()): ShiftCode {
  const hour = date.getHours();
  if (hour >= 6 && hour < 14) return 'A';
  if (hour >= 14 && hour < 22) return 'B';
  return 'C';
}

export function getShiftTimeRange(shift: ShiftCode): { from: string; to: string } {
  switch (shift) {
    case 'A':
      return { from: '06:00', to: '14:00' };
    case 'B':
      return { from: '14:00', to: '22:00' };
    case 'C':
      return { from: '22:00', to: '06:00' };
  }
}

export function computeValidToIso(dateKey: string, validFrom: string, validTo: string): string {
  const base = new Date(`${dateKey}T${validTo}:00`);
  if (Number.isNaN(base.getTime())) {
    return new Date(Date.now() + 8 * 3600 * 1000).toISOString();
  }
  const [fromH, fromM] = validFrom.split(':').map(Number);
  const [toH, toM] = validTo.split(':').map(Number);
  if (toH * 60 + toM <= fromH * 60 + fromM) {
    base.setDate(base.getDate() + 1);
  }
  return base.toISOString();
}

export function getDerivedStatus(permit: PermitRecord, nowMs = Date.now()): DerivedStatus {
  if (permit.status === 'closed') return 'closed';
  const validToMs = Date.parse(permit.validToIso);
  if (!Number.isNaN(validToMs) && validToMs < nowMs) {
    return 'expired';
  }
  return 'active';
}

export function generatePermitNumber(type: PermitType, existingCount: number): string {
  const prefix = PERMIT_TYPE_META[type].numberPrefix;
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(3, '0');
  const rand = String(Math.floor(10 + Math.random() * 89));
  return `${prefix}/${year}-${seq}${rand}`;
}

export function generateDocId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `ptw_${ts}_${rand}`;
}

export function formatShortDateTime(iso: string | undefined | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd MMM yyyy, HH:mm');
  } catch {
    return iso;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function getTodayKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/**
 * Compresses an uploaded/captured image client-side using Canvas to fit safely
 * inside a dedicated Firestore evidence subcollection document (<= 280 KB).
 */
export async function compressImageFile(
  file: File,
  maxWidth = 960,
  targetMaxBytes = 220000,
): Promise<{ dataUrl: string; sizeBytes: number; fileName: string }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file selected.'));
    el.src = rawUrl;
  });

  let width = img.naturalWidth;
  let height = img.naturalHeight;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize image processor.');

  let quality = 0.72;
  let dataUrl = '';
  let sizeBytes = 0;

  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    sizeBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
    if (sizeBytes <= targetMaxBytes) {
      break;
    }
    quality = Math.max(0.35, quality - 0.1);
    if (attempt >= 2) {
      width = Math.round(width * 0.8);
      height = Math.round(height * 0.8);
    }
  }

  if (sizeBytes > 315000) {
    throw new Error('Image is still too large after compression. Please capture a closer photo.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'evidence.jpg';
  return { dataUrl, sizeBytes, fileName: safeName };
}

function escapeCsvCell(value: unknown): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportPermitsToCsv(permits: PermitRecord[], fileName: string) {
  const headers = [
    'Permit Number',
    'Permit Type',
    'Doc ID',
    'Status',
    'Date',
    'Shift',
    'Valid From',
    'Valid To',
    'Area / Location',
    'Machine / Equipment ID',
    'Description',
    'Working Agency',
    'Issuer Name',
    'Receiver Name',
    'In-Charge / Watcher',
    'Workers',
    'LOTO Lock No.',
    'Isolator Name',
    'O2 %',
    'LEL %',
    'LOTO Photo',
    'Area Photo',
    'Issued At',
    'Closed At',
    'Closed By',
  ];

  const rows = permits.map((p) => {
    const derived = getDerivedStatus(p);
    return [
      p.permitNumber,
      PERMIT_TYPE_META[p.permitType].shortTitle,
      p.docId,
      derived.toUpperCase(),
      p.dateKey,
      p.shift,
      p.validFrom,
      p.validTo,
      p.area,
      p.machineId,
      p.description,
      p.workingAgency,
      p.issuerName,
      p.receiverName,
      p.inChargeName || p.specificMeta.fireWatcherName || p.specificMeta.holeWatcherName || '',
      p.workers.filter(Boolean).join('; '),
      p.isolation.lockNumbers,
      p.isolation.isolatorName,
      p.specificMeta.gasTest?.oxygen || '',
      p.specificMeta.gasTest?.lel || '',
      p.hasLotoPhoto ? 'Attached' : 'Missing',
      p.hasAreaPhoto ? 'Attached' : 'Missing',
      p.issuedAtIso,
      p.closure?.closedAtIso || '',
      p.closure?.closedBy || '',
    ].map(escapeCsvCell);
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
