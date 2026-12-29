import { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import type { PermitType } from '../types/permit';
import { PERMIT_TYPE_META, PPE_BY_TYPE } from '../data/permitTemplates';
import { PermitTypeIcon } from './PermitBadges';

const FORM_IMAGES: Record<PermitType, { title: string; url: string }[]> = {
  general: [
    { title: 'General / Cold Work Permit — Page 1', url: '/assets/aistudio/General_permit_1_a95726cd.jpeg' },
    { title: 'General / Cold Work Permit — Page 2', url: '/assets/aistudio/General_permit_2_fabd5df9.jpeg' },
  ],
  height: [
    { title: 'Work at Height Permit — Page 1', url: '/assets/aistudio/height_1_d216aaad.jpeg' },
    { title: 'Work at Height Permit — Page 2', url: '/assets/aistudio/height_2_2d1a777e.jpeg' },
  ],
  hot: [
    { title: 'Hot Work Permit — Page 1', url: '/assets/aistudio/hot_-1_a4123301.jpeg' },
    { title: 'Hot Work Permit — Page 2', url: '/assets/aistudio/hot_-2__9a19d11a.jpeg' },
  ],
  confined: [
    { title: 'Confined Space Entry Permit — Page 1', url: '/assets/aistudio/Confind_-1_c6c1c9df.jpeg' },
    { title: 'Confined Space Entry Permit — Page 2', url: '/assets/aistudio/Confind_-_2_0bbe7cc6.jpeg' },
  ],
};

export function PermitStandards({ onStartPermit }: { onStartPermit: (type: PermitType) => void }) {
  const [preview, setPreview] = useState<{ title: string; url: string } | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900">
          EHS Permit Standards & Reference Forms
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Digital permit workflows mirror these four controlled Britannia EHS formats verbatim, retaining closed records for 6 months.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {(['general', 'height', 'hot', 'confined'] as PermitType[]).map((type) => {
          const meta = PERMIT_TYPE_META[type];
          const mandatoryPpe = PPE_BY_TYPE[type].filter((p) => p.mandatory);
          const imgs = FORM_IMAGES[type];

          return (
            <div key={type} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <PermitTypeIcon type={type} className="w-5 h-5" />
                  <div>
                    <h2 className="text-base font-bold font-display text-slate-900">{meta.title}</h2>
                    <p className="text-xs font-mono text-slate-500">
                      {meta.docId} · Rev {meta.revision} · {meta.effectiveDate}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartPermit(type)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#0052cc] bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Issue
                </button>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed">{meta.warningNote}</p>

              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Mandatory PPE: </span>
                {mandatoryPpe.map((p) => p.label).join(' · ')}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {imgs.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setPreview(img)}
                    className="group relative border border-slate-200 rounded-md overflow-hidden aspect-[3/4] bg-slate-100 cursor-pointer text-left"
                  >
                    <img
                      src={img.url}
                      alt={img.title}
                      className="w-full h-full object-cover object-top"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-2 flex items-center justify-between text-white text-[11px] font-medium">
                      <span className="truncate">{img.title.split('—')[1]?.trim()}</span>
                      <ZoomIn className="w-3.5 h-3.5 shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {preview && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-white mb-2">
              <span className="text-sm font-semibold">{preview.title}</span>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="p-1.5 hover:bg-white/10 rounded cursor-pointer"
                aria-label="Close reference image"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={preview.url}
              alt={preview.title}
              className="w-full max-h-[84vh] object-contain rounded bg-black"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      )}
    </div>
  );
}
