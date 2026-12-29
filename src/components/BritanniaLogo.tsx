import { BRITANNIA_LOGO_SVG_DATA_URL } from '../utils/britanniaLogo';

interface BritanniaLogoProps {
  className?: string;
}

/**
 * Displays the full, uncropped Britannia logo using object-contain and auto width
 * so the red/yellow/green curves and complete "BRITANNIA" wordmark never clip.
 */
export function BritanniaLogo({ className = 'h-10' }: BritanniaLogoProps) {
  return (
    <span className="inline-flex items-center justify-center bg-white shrink-0">
      <img
        src={BRITANNIA_LOGO_SVG_DATA_URL}
        alt="Britannia logo"
        className={`${className} w-auto max-w-none object-contain block`}
      />
    </span>
  );
}
