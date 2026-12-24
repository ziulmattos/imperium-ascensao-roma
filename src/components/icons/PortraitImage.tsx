import { useEffect, useState } from 'react';

interface PortraitImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackBg?: string;
}

function getInitials(label: string): string {
  const words = label
    .replace(/[—•\-()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0 && !['de', 'da', 'do', 'dos', 'das', 'e'].includes(w.toLowerCase()));
  if (words.length === 0) return 'SP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function PortraitImage({ src, alt, className = '', fallbackBg }: PortraitImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        title={alt}
        className={`${className} flex items-center justify-center font-display font-bold text-gold-300 tracking-wider select-none overflow-hidden`}
        style={{
          background: fallbackBg ?? 'linear-gradient(135deg, #4A1C16 0%, #1B140E 100%)',
        }}
      >
        <span className="text-base drop-shadow-sm">{getInitials(alt)}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
