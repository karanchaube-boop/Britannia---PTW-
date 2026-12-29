import React, { useRef, useState } from 'react';
import { Camera, Upload, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { compressImageFile, formatBytes } from '../utils/permitUtils';

export interface UploadedPhotoState {
  dataUrl: string;
  sizeBytes: number;
  fileName: string;
  capturedAtIso: string;
}

interface PhotoUploadCardProps {
  title: string;
  description: string;
  required?: boolean;
  value: UploadedPhotoState | null;
  onChange: (photo: UploadedPhotoState | null) => void;
}

export function PhotoUploadCard({
  title,
  description,
  required = true,
  value,
  onChange,
}: PhotoUploadCardProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const compressed = await compressImageFile(file);
      onChange({
        ...compressed,
        capturedAtIso: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="border border-slate-200 rounded-lg bg-white p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            {title}
            {required && <span className="text-red-600 ml-1">*</span>}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>
        {value && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Ready
          </span>
        )}
      </div>

      {value ? (
        <div className="space-y-2.5">
          <div className="relative rounded-md overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
            <img
              src={value.dataUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-mono tabular-nums truncate">
              {value.fileName} · {formatBytes(value.sizeBytes)}
            </span>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 text-red-700 hover:text-red-800 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="border border-dashed border-slate-300 rounded-md bg-slate-50 p-5 flex flex-col items-center justify-center text-center gap-3 min-h-[180px]">
          <Camera className="w-7 h-7 text-slate-400" />
          <p className="text-xs text-slate-600 max-w-xs">
            Capture live photo on-site or select an existing image. Photos are compressed automatically for fast plant-floor sync.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0052cc] hover:bg-[#003e99] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              {processing ? 'Processing...' : 'Take Photo'}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Gallery
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
