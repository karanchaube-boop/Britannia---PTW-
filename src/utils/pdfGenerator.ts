import { jsPDF } from 'jspdf';
import { format } from 'date-fns';
import type { PermitEvidence, PermitRecord, TriState } from '../types/permit';
import { PERMIT_TYPE_META, PPE_BY_TYPE } from '../data/permitTemplates';
import { formatBytes, formatShortDateTime, getDerivedStatus } from './permitUtils';
import { fetchPermitEvidence } from '../services/permitService';
import { getBritanniaLogoPngDataUrl } from './britanniaLogo';

interface EvidencePair {
  loto: PermitEvidence | null;
  area: PermitEvidence | null;
}

const SAFETY_BLUE: [number, number, number] = [0, 82, 204];
const DARK_SLATE: [number, number, number] = [15, 23, 42];
const BORDER_COLOR: [number, number, number] = [203, 213, 225];
const BORDER_DARK: [number, number, number] = [100, 116, 139];
const MUTED_TEXT: [number, number, number] = [71, 85, 105];
const SURFACE_BG: [number, number, number] = [248, 250, 252];
const ACTIVE_GREEN: [number, number, number] = [21, 128, 61];
const ALERT_RED: [number, number, number] = [185, 28, 28];
const CLOSED_SLATE: [number, number, number] = [71, 85, 105];

function sanitizeFileSegment(val: string): string {
  return val
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'NA';
}

function triText(val?: TriState): string {
  if (val === 'yes') return 'YES';
  if (val === 'no') return 'NO';
  return 'N/A';
}

function loadImageMeta(dataUrl: string): Promise<{ width: number; height: number; format: 'JPEG' | 'PNG' | 'WEBP' }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const fmt: 'JPEG' | 'PNG' | 'WEBP' = dataUrl.startsWith('data:image/png')
        ? 'PNG'
        : dataUrl.startsWith('data:image/webp')
          ? 'WEBP'
          : 'JPEG';
      resolve({ width: img.naturalWidth || 4, height: img.naturalHeight || 3, format: fmt });
    };
    img.onerror = () => reject(new Error('Could not decode photo for PDF embedding.'));
    img.src = dataUrl;
  });
}

function drawCheckMark(doc: jsPDF, x: number, y: number, size: number, checked: boolean) {
  doc.setLineWidth(0.35);
  if (checked) {
    doc.setDrawColor(...ACTIVE_GREEN);
    doc.setFillColor(240, 253, 244);
    doc.rect(x, y, size, size, 'FD');
    doc.setLineWidth(0.55);
    doc.line(x + size * 0.2, y + size * 0.52, x + size * 0.42, y + size * 0.78);
    doc.line(x + size * 0.42, y + size * 0.78, x + size * 0.82, y + size * 0.24);
  } else {
    doc.setDrawColor(...ALERT_RED);
    doc.setFillColor(254, 242, 242);
    doc.rect(x, y, size, size, 'FD');
    doc.setLineWidth(0.45);
    doc.line(x + size * 0.25, y + size * 0.25, x + size * 0.75, y + size * 0.75);
    doc.line(x + size * 0.75, y + size * 0.25, x + size * 0.25, y + size * 0.75);
  }
}

export function buildPermitPdfFilename(permit: PermitRecord): string {
  const pid = sanitizeFileSegment(permit.permitNumber);
  const machine = sanitizeFileSegment(permit.machineId);
  const datePart = sanitizeFileSegment(permit.dateKey);
  return `PTW_${pid}_${machine}_${datePart}.pdf`;
}

export async function generateFullPermitPdf(
  permit: PermitRecord,
  providedEvidence?: EvidencePair,
): Promise<string> {
  const evidence: EvidencePair =
    providedEvidence && (providedEvidence.loto || providedEvidence.area)
      ? providedEvidence
      : await fetchPermitEvidence(permit.id).catch(() => ({ loto: null, area: null }));

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 11;
  const contentW = pageWidth - margin * 2; // 188mm
  const bottomLimit = pageHeight - 16;

  const meta = PERMIT_TYPE_META[permit.permitType];
  const derived = getDerivedStatus(permit);
  const statusColor =
    derived === 'active' ? ACTIVE_GREEN : derived === 'expired' ? ALERT_RED : CLOSED_SLATE;
  const statusLabel = derived.toUpperCase();

  let y = margin;

  function ensureSpace(neededHeight: number) {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = margin;
    }
  }

  function drawSectionHeader(title: string) {
    ensureSpace(12);
    doc.setFillColor(...SAFETY_BLUE);
    doc.rect(margin, y, contentW, 6.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(title.toUpperCase(), margin + 2.5, y + 4.2);
    y += 6.2;
  }

  // --- 1. OFFICIAL HEADER ---
  const logoAsset = await getBritanniaLogoPngDataUrl().catch(() => null);

  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.45);
  doc.rect(margin, y, contentW, 26);

  // Left white logo box (proper padding, full aspect ratio preserved, no clipping)
  doc.setFillColor(255, 255, 255);
  doc.rect(margin + 0.25, y + 0.25, 49.5, 25.5, 'F');
  doc.line(margin + 50, y, margin + 50, y + 26);

  if (logoAsset) {
    // Target ~45px visual height (~14mm) bounded cleanly inside 44mm × 17mm inner box
    const maxLogoW = 43.5;
    const maxLogoH = 15.5;
    const aspect = logoAsset.width / logoAsset.height;
    let drawW = maxLogoW;
    let drawH = drawW / aspect;
    if (drawH > maxLogoH) {
      drawH = maxLogoH;
      drawW = drawH * aspect;
    }
    const lx = margin + (50 - drawW) / 2;
    const ly = y + 3.2 + (maxLogoH - drawH) / 2;
    doc.addImage(logoAsset.dataUrl, 'PNG', lx, ly, drawW, drawH, undefined, 'FAST');
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(236, 28, 36);
    doc.text('BRITANNIA', margin + 25, y + 12, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('CORPORATE EHS SYSTEM', margin + 25, y + 22.8, { align: 'center' });

  // Center Document Title
  doc.setTextColor(...DARK_SLATE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('PERMIT TO WORK', margin + 96, y + 10, { align: 'center' });
  doc.setFontSize(8.2);
  doc.setTextColor(...SAFETY_BLUE);
  doc.text(meta.title.toUpperCase(), margin + 96, y + 14.8, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...MUTED_TEXT);
  doc.text(`Controlled Doc: ${permit.docId}  |  Rev: ${meta.revision}`, margin + 96, y + 20.5, {
    align: 'center',
  });

  // Right Permit ID & Status Badge
  doc.line(margin + 142, y, margin + 142, y + 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('PERMIT NUMBER', margin + 145, y + 5.2);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...DARK_SLATE);
  const pNumLines = doc.splitTextToSize(permit.permitNumber, 40);
  doc.text(pNumLines, margin + 145, y + 10.2);

  // Status badge pill
  doc.setFillColor(...statusColor);
  doc.roundedRect(margin + 145, y + 16, 28, 6.2, 1.2, 1.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text(statusLabel, margin + 159, y + 20.3, { align: 'center' });

  y += 26;

  // Sub-header strip: Issue Date, Time, Valid Till, Shift
  doc.setFillColor(...SURFACE_BG);
  doc.setDrawColor(...BORDER_DARK);
  doc.rect(margin, y, contentW, 9.5, 'FD');

  const metaCols = [
    { label: 'ISSUE DATE', value: permit.dateKey, x: margin + 2.5 },
    { label: 'ISSUE TIME', value: permit.validFrom || format(new Date(permit.issuedAtIso), 'HH:mm'), x: margin + 40 },
    { label: 'VALID TILL', value: `${permit.validTo}`, x: margin + 76 },
    { label: 'SHIFT', value: `Shift ${permit.shift}`, x: margin + 114 },
    { label: 'PERMIT TYPE', value: meta.shortTitle, x: margin + 145 },
  ];

  for (const col of metaCols) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(col.label, col.x, y + 3.4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...DARK_SLATE);
    doc.text(col.value, col.x, y + 7.6);
  }
  y += 12.5;

  // --- 2. LOCATION & EQUIPMENT DETAILS ---
  drawSectionHeader('1. Location & Equipment Details');
  const descLines = doc.splitTextToSize(permit.description || '—', contentW - 6);
  const locBoxH = Math.max(20, 14 + descLines.length * 3.8);
  ensureSpace(locBoxH);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.3);
  doc.rect(margin, y, contentW, locBoxH);
  doc.line(margin + contentW / 2, y, margin + contentW / 2, y + 10.5);
  doc.line(margin, y + 10.5, margin + contentW, y + 10.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('AREA / ZONE', margin + 2.5, y + 3.5);
  doc.text('MACHINE NUMBER / EQUIPMENT ID', margin + contentW / 2 + 2.5, y + 3.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...DARK_SLATE);
  doc.text(permit.area || '—', margin + 2.5, y + 8.3);
  doc.setFont('courier', 'bold');
  doc.text(permit.machineId || '—', margin + contentW / 2 + 2.5, y + 8.3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('WORK DESCRIPTION / PURPOSE', margin + 2.5, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...DARK_SLATE);
  doc.text(descLines, margin + 2.5, y + 18.2);
  y += locBoxH + 3;

  // --- 3. PERSONNEL DETAILS ---
  drawSectionHeader('2. Personnel Details');
  const watcherName =
    permit.specificMeta.fireWatcherName ||
    permit.specificMeta.holeWatcherName ||
    permit.inChargeName ||
    '—';
  const watcherLabel =
    permit.permitType === 'hot'
      ? 'FIRE WATCHER'
      : permit.permitType === 'confined'
        ? 'HOLE WATCHER / OBSERVER'
        : 'JOB IN-CHARGE';
  const crewList = permit.workers.filter(Boolean);
  const crewText =
    crewList.length > 0 ? `${crewList.length} member(s): ${crewList.join(', ')}` : 'Not listed separately';
  const crewLines = doc.splitTextToSize(crewText, contentW - 5);
  const persH = 12 + crewLines.length * 3.6 + 4;
  ensureSpace(persH);

  doc.setDrawColor(...BORDER_COLOR);
  doc.rect(margin, y, contentW, persH);
  const colW3 = contentW / 3;
  doc.line(margin + colW3, y, margin + colW3, y + 11);
  doc.line(margin + colW3 * 2, y, margin + colW3 * 2, y + 11);
  doc.line(margin, y + 11, margin + contentW, y + 11);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('PERMIT ISSUER NAME', margin + 2.5, y + 3.6);
  doc.text('PERMIT RECEIVER NAME', margin + colW3 + 2.5, y + 3.6);
  doc.text(watcherLabel, margin + colW3 * 2 + 2.5, y + 3.6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...DARK_SLATE);
  doc.text(doc.splitTextToSize(permit.issuerName || '—', colW3 - 5)[0], margin + 2.5, y + 8.4);
  doc.text(doc.splitTextToSize(permit.receiverName || '—', colW3 - 5)[0], margin + colW3 + 2.5, y + 8.4);
  doc.text(doc.splitTextToSize(watcherName, colW3 - 5)[0], margin + colW3 * 2 + 2.5, y + 8.4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('CREW COUNT & WORKING PERSONNEL / AGENCY', margin + 2.5, y + 14.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...DARK_SLATE);
  doc.text(crewLines, margin + 2.5, y + 18.3);
  y += persH + 3;

  // --- 4. MANDATORY PPE CHECKLIST (2-COLUMN GRID) ---
  drawSectionHeader('3. Mandatory & Risk-Based PPE Checklist');
  const ppeItems = PPE_BY_TYPE[permit.permitType];
  const half = Math.ceil(ppeItems.length / 2);
  const rowH = 6.2;
  const ppeBoxH = half * rowH + 2;
  ensureSpace(ppeBoxH);

  doc.setDrawColor(...BORDER_COLOR);
  doc.rect(margin, y, contentW, ppeBoxH);
  doc.line(margin + contentW / 2, y, margin + contentW / 2, y + ppeBoxH);

  for (let i = 0; i < ppeItems.length; i++) {
    const item = ppeItems[i];
    const colIdx = i < half ? 0 : 1;
    const rowIdx = i < half ? i : i - half;
    const ix = margin + colIdx * (contentW / 2) + 3;
    const iy = y + 1.5 + rowIdx * rowH;
    const checked = Boolean(permit.ppeChecks[item.id]);

    drawCheckMark(doc, ix, iy + 0.8, 3.8, checked);

    doc.setFont('helvetica', item.mandatory ? 'bold' : 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...DARK_SLATE);
    const labelStr = `${item.label}${item.mandatory ? ' *' : ''}`;
    doc.text(doc.splitTextToSize(labelStr, contentW / 2 - 22)[0], ix + 5.6, iy + 3.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    if (checked) {
      doc.setTextColor(...ACTIVE_GREEN);
      doc.text('YES', margin + (colIdx + 1) * (contentW / 2) - 8.5, iy + 3.8);
    } else {
      doc.setTextColor(...ALERT_RED);
      doc.text('NO', margin + (colIdx + 1) * (contentW / 2) - 8.5, iy + 3.8);
    }
  }
  y += ppeBoxH + 3;

  // --- 5. CYLINDER & SAFETY CONTROLS (IF USED) ---
  const cyl = permit.specificMeta.cylinderControls;
  if (cyl && cyl.used) {
    drawSectionHeader('4. Cylinder & Gas Safety Controls');
    ensureSpace(13);
    doc.setDrawColor(...BORDER_COLOR);
    doc.rect(margin, y, contentW, 12);
    doc.line(margin + 94, y, margin + 94, y + 12);
    doc.line(margin + 141, y, margin + 141, y + 12);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...MUTED_TEXT);
    doc.text('SELECTED GAS CYLINDER(S)', margin + 2.5, y + 3.6);
    doc.text('FLASHBACK ARRESTOR', margin + 96.5, y + 3.6);
    doc.text('UPRIGHT & CHAINED', margin + 143.5, y + 3.6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...DARK_SLATE);
    const cylListText = cyl.cylinders.length > 0 ? cyl.cylinders.join(', ') : 'None specified';
    doc.text(doc.splitTextToSize(cylListText, 88)[0], margin + 2.5, y + 8.6);
    doc.text(triText(cyl.flashbackArrestor), margin + 96.5, y + 8.6);
    doc.text(triText(cyl.uprightChained), margin + 143.5, y + 8.6);
    y += 15;
  }

  // --- 6. ENERGY ISOLATION / LOTO & GAS TEST SUMMARY ---
  const secIsoNum = cyl && cyl.used ? '5' : '4';
  drawSectionHeader(`${secIsoNum}. Energy Isolation (LOTO) & Gas Test Summary`);
  ensureSpace(14);
  doc.setDrawColor(...BORDER_COLOR);
  const showGas = permit.permitType === 'hot' || permit.permitType === 'confined';
  const isoH = showGas ? 20 : 11;
  doc.rect(margin, y, contentW, isoH);

  const isoCol = contentW / 4;
  for (let c = 1; c < 4; c++) {
    doc.line(margin + isoCol * c, y, margin + isoCol * c, y + 11);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(...MUTED_TEXT);
  doc.text('LOTO REQUIRED / SUPPLY', margin + 2.5, y + 3.5);
  doc.text('LOCK NUMBER(S)', margin + isoCol + 2.5, y + 3.5);
  doc.text('ISOLATOR NAME', margin + isoCol * 2 + 2.5, y + 3.5);
  doc.text('ZERO ENERGY CONFIRMED', margin + isoCol * 3 + 2.5, y + 3.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...DARK_SLATE);
  doc.text(
    permit.isolation.required ? `YES (${permit.isolation.electricalSupply.toUpperCase()})` : 'NOT REQUIRED',
    margin + 2.5,
    y + 8.2,
  );
  doc.setFont('courier', 'bold');
  doc.text(doc.splitTextToSize(permit.isolation.lockNumbers || '—', isoCol - 5)[0], margin + isoCol + 2.5, y + 8.2);
  doc.setFont('helvetica', 'bold');
  doc.text(doc.splitTextToSize(permit.isolation.isolatorName || '—', isoCol - 5)[0], margin + isoCol * 2 + 2.5, y + 8.2);
  doc.text(permit.isolation.equipmentIsolatedConfirmed ? 'YES' : 'NO', margin + isoCol * 3 + 2.5, y + 8.2);

  if (showGas) {
    doc.line(margin, y + 11, margin + contentW, y + 11);
    doc.setFillColor(...SURFACE_BG);
    doc.rect(margin + 0.2, y + 11.2, contentW - 0.4, 8.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...MUTED_TEXT);
    const gt = permit.specificMeta.gasTest;
    doc.text(
      permit.permitType === 'confined'
        ? `GAS TEST READINGS — O2: ${gt?.oxygen || '—'}% (Safe: 20.5–23.0%)   |   Combustibles: ${gt?.lel || '0'}% LEL   |   Toxic < TLV: ${triText(gt?.toxicBelowTlv)}   |   Rescue Plan: ${permit.specificMeta.rescuePlanAttached ? 'ATTACHED' : 'NO'}`
        : `HOT WORK GAS & FLAME — Flame Type: ${permit.specificMeta.flameType || '—'}   |   LEL: ${gt?.lel || '0'}%   |   UEL: ${gt?.uel || '0'}%   |   Wind Checked: ${triText(permit.specificMeta.windConsidered)}`,
      margin + 2.5,
      y + 16.5,
    );
  }
  y += isoH + 3;

  // --- 7. PHOTO EVIDENCE SECTION (SIDE-BY-SIDE, PROPORTIONAL, NO SPLIT) ---
  const secPhotoNum = cyl && cyl.used ? '6' : '5';
  const photoCardH = 74;
  ensureSpace(photoCardH + 10);
  drawSectionHeader(`${secPhotoNum}. Mandatory Photo Evidence (LOTO & Work Area)`);
  doc.setDrawColor(...BORDER_COLOR);
  doc.rect(margin, y, contentW, photoCardH);

  const halfW = contentW / 2;
  doc.line(margin + halfW, y, margin + halfW, y + photoCardH);

  const photoSlots: Array<{ title: string; item: PermitEvidence | null; xStart: number }> = [
    { title: 'LOTO (Lockout / Tagout) Photo', item: evidence.loto, xStart: margin },
    { title: 'Work Area Condition Photo', item: evidence.area, xStart: margin + halfW },
  ];

  for (const slot of photoSlots) {
    const pad = 3.5;
    const boxX = slot.xStart + pad;
    const boxY = y + 8;
    const boxW = halfW - pad * 2;
    const boxH = 56;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...DARK_SLATE);
    doc.text(slot.title, boxX, y + 5.5);

    doc.setDrawColor(...BORDER_COLOR);
    doc.setFillColor(...SURFACE_BG);
    doc.rect(boxX, boxY, boxW, boxH, 'FD');

    if (slot.item?.dataUrl) {
      try {
        const imgMeta = await loadImageMeta(slot.item.dataUrl);
        const ratio = imgMeta.width / imgMeta.height;
        const boxRatio = boxW / boxH;
        let drawW = boxW - 2;
        let drawH = drawW / ratio;
        if (ratio < boxRatio) {
          drawH = boxH - 2;
          drawW = drawH * ratio;
        }
        const dx = boxX + (boxW - drawW) / 2;
        const dy = boxY + (boxH - drawH) / 2;
        doc.addImage(slot.item.dataUrl, imgMeta.format, dx, dy, drawW, drawH, undefined, 'FAST');
      } catch {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MUTED_TEXT);
        doc.text('Image preview unavailable', boxX + boxW / 2, boxY + boxH / 2, { align: 'center' });
      }
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...MUTED_TEXT);
      doc.text(
        `${formatShortDateTime(slot.item.capturedAtIso)}  ·  ${formatBytes(slot.item.sizeBytes)}`,
        boxX,
        boxY + boxH + 4.5,
      );
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...MUTED_TEXT);
      doc.text('No photo attached', boxX + boxW / 2, boxY + boxH / 2, { align: 'center' });
    }
  }
  y += photoCardH + 3.5;

  // --- 8. SIGN-OFF & CLOSURE FOOTER ---
  const secSignNum = cyl && cyl.used ? '7' : '6';
  const signH = 42;
  ensureSpace(signH + 10);
  drawSectionHeader(`${secSignNum}. Authorization, Acceptance & Closure Verification`);
  doc.setDrawColor(...BORDER_DARK);
  doc.rect(margin, y, contentW, signH);

  const sCol = contentW / 3;
  doc.line(margin + sCol, y, margin + sCol, y + signH);
  doc.line(margin + sCol * 2, y, margin + sCol * 2, y + signH);

  async function drawSignatureImage(dataUrl: string | undefined, boxX: number, boxY: number, maxW: number, maxH: number) {
    if (!dataUrl) return;
    try {
      const imgMeta = await loadImageMeta(dataUrl);
      const ratio = imgMeta.width / imgMeta.height;
      let drawW = maxW;
      let drawH = drawW / ratio;
      if (drawH > maxH) {
        drawH = maxH;
        drawW = drawH * ratio;
      }
      const dx = boxX + (maxW - drawW) / 2;
      const dy = boxY + (maxH - drawH) / 2;
      doc.addImage(dataUrl, imgMeta.format, dx, dy, drawW, drawH, undefined, 'FAST');
    } catch {
      // leave blank gracefully if image fails to decode
    }
  }

  // Box 1: Issuer Approval
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...SAFETY_BLUE);
  doc.text('ISSUER APPROVAL', margin + 2.5, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...DARK_SLATE);
  doc.text(doc.splitTextToSize(permit.issuerName || '—', sCol - 5)[0], margin + 2.5, y + 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text(
    `Issued: ${formatShortDateTime(permit.specificMeta.signatures?.issuerSignedAtIso || permit.issuedAtIso)}`,
    margin + 2.5,
    y + 13.4,
  );
  await drawSignatureImage(
    permit.specificMeta.signatures?.issuerSignature,
    margin + 3,
    y + 15,
    sCol - 6,
    18.5,
  );
  doc.setDrawColor(...BORDER_DARK);
  doc.line(margin + 2.5, y + 34.5, margin + sCol - 3.5, y + 34.5);
  doc.setFontSize(6);
  doc.text('Digital Signature — Issuer', margin + 2.5, y + 38.5);

  // Box 2: Receiver Acceptance
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...SAFETY_BLUE);
  doc.text('RECEIVER ACCEPTANCE', margin + sCol + 2.5, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...DARK_SLATE);
  doc.text(doc.splitTextToSize(permit.receiverName || '—', sCol - 5)[0], margin + sCol + 2.5, y + 9.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED_TEXT);
  doc.text(
    `Field Insp.: ${triText(permit.receiverAck.fieldInspectionDone)}  |  First Aid: ${permit.receiverAck.understoodAndFirstAidKnown ? 'YES' : 'NO'}`,
    margin + sCol + 2.5,
    y + 13.4,
  );
  await drawSignatureImage(
    permit.specificMeta.signatures?.receiverSignature,
    margin + sCol + 3,
    y + 15,
    sCol - 6,
    18.5,
  );
  doc.setDrawColor(...BORDER_DARK);
  doc.line(margin + sCol + 2.5, y + 34.5, margin + sCol * 2 - 3.5, y + 34.5);
  doc.setFontSize(6);
  doc.text('Digital Signature — Receiver', margin + sCol + 2.5, y + 38.5);

  // Box 3: Closure / De-isolation Verification
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...(permit.closure ? ACTIVE_GREEN : MUTED_TEXT));
  doc.text('CLOSURE / DE-ISOLATION', margin + sCol * 2 + 2.5, y + 4.5);
  if (permit.closure) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...DARK_SLATE);
    doc.text(
      doc.splitTextToSize(`By: ${permit.closure.closedBy}`, sCol - 5)[0],
      margin + sCol * 2 + 2.5,
      y + 9.5,
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.1);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(
      `Closed: ${formatShortDateTime(permit.closure.closedAtIso)}  |  LOTO: ${triText(permit.closure.lotoRestored)}`,
      margin + sCol * 2 + 2.5,
      y + 13.4,
    );
    await drawSignatureImage(
      permit.closure.closedBySignature || permit.closure.handedBackSignature,
      margin + sCol * 2 + 3,
      y + 15,
      sCol - 6,
      18.5,
    );
    doc.setDrawColor(...BORDER_DARK);
    doc.line(margin + sCol * 2 + 2.5, y + 34.5, margin + contentW - 3.5, y + 34.5);
    doc.setFontSize(6);
    doc.text(`Handed Back: ${permit.closure.handedBackBy}`.slice(0, 34), margin + sCol * 2 + 2.5, y + 38.5);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED_TEXT);
    doc.text('Permit currently ACTIVE — open', margin + sCol * 2 + 2.5, y + 14.5);
    doc.text('Complete de-isolation upon close.', margin + sCol * 2 + 2.5, y + 19.5);
    doc.setDrawColor(...BORDER_DARK);
    doc.line(margin + sCol * 2 + 2.5, y + 34.5, margin + contentW - 3.5, y + 34.5);
    doc.setFontSize(6);
    doc.text('Closing Signature & Timestamp', margin + sCol * 2 + 2.5, y + 38.5);
  }

  // --- 9. WATERMARK & PAGE NUMBER FOOTER ON EVERY PAGE ---
  const totalPages = doc.getNumberOfPages();
  const generatedStamp = format(new Date(), 'dd MMM yyyy, HH:mm:ss');
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED_TEXT);
    doc.text(`Generated on ${generatedStamp}  ·  Retain closed permits for 6 months`, margin, pageHeight - 7.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7.5, { align: 'right' });
  }

  const fileName = buildPermitPdfFilename(permit);
  doc.save(fileName);
  return fileName;
}
