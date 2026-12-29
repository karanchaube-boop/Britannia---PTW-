import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, CheckCircle2, PenTool } from 'lucide-react';

interface SignaturePadProps {
  label: string;
  signerName?: string;
  required?: boolean;
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}

const LOGICAL_WIDTH = 420;
const LOGICAL_HEIGHT = 132;

export function SignaturePad({
  label,
  signerName,
  required = true,
  value,
  onChange,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hasInkRef = useRef(Boolean(value));
  const [hasInk, setHasInk] = useState(Boolean(value));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initialize crisp white canvas background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Draw subtle baseline guide
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(16, LOGICAL_HEIGHT - 24);
    ctx.lineTo(LOGICAL_WIDTH - 16, LOGICAL_HEIGHT - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      };
      img.src = value;
      hasInkRef.current = true;
      setHasInk(true);
    } else {
      hasInkRef.current = false;
      setHasInk(false);
    }
    // Only reset on explicit clear or initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function getCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  function startStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getCoords(e);
    drawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.3, 0, Math.PI * 2);
    ctx.fill();
    hasInkRef.current = true;
    setHasInk(true);
  }

  function moveStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCoords(e);
    const prev = lastPointRef.current;
    if (!prev) {
      lastPointRef.current = pt;
      return;
    }

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  }

  function endStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    if (hasInkRef.current) {
      // Export compact clean JPEG (tiny ~4-10 KB, solid white bg for crisp PDF embedding)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      onChange(dataUrl);
    }
  }

  function handleClear() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(16, LOGICAL_HEIGHT - 24);
    ctx.lineTo(LOGICAL_WIDTH - 16, LOGICAL_HEIGHT - 24);
    ctx.stroke();
    ctx.setLineDash([]);
    hasInkRef.current = false;
    setHasInk(false);
    onChange(null);
  }

  return (
    <div className="border border-slate-200 rounded-lg bg-white p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <label className="text-xs font-bold text-slate-900">
            {label}
            {required && <span className="text-red-600 ml-1">*</span>}
          </label>
          {signerName && (
            <div className="text-[11px] text-slate-500 truncate max-w-[220px]">{signerName}</div>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasInk ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Signed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <PenTool className="w-3 h-3" />
              Sign below
            </span>
          )}
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        </div>
      </div>

      <div className="relative border border-slate-300 rounded-md overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          width={LOGICAL_WIDTH}
          height={LOGICAL_HEIGHT}
          onPointerDown={startStroke}
          onPointerMove={moveStroke}
          onPointerUp={endStroke}
          onPointerLeave={endStroke}
          onPointerCancel={endStroke}
          className="w-full h-[120px] touch-none cursor-crosshair block"
          aria-label={label}
        />
        {!hasInk && (
          <div className="pointer-events-none absolute inset-x-0 bottom-7 text-center text-[11px] text-slate-400 select-none">
            Draw signature using finger, stylus, or mouse
          </div>
        )}
      </div>
    </div>
  );
}
