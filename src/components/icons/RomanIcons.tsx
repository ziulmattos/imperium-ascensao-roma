import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export function AquilaIcon({ size = 24, ...props }: IconProps) {
  return (
    <svg {...base(size)} strokeWidth={1.5} {...props}>
      <path d="M12 4l2 2.5-2 2-2-2L12 4z" fill="currentColor" opacity={0.9} />
      <path d="M2 8c3 0 5.5 1 7.5 3.5L12 9l2.5 2.5C16.5 9 19 8 22 8c-1.5 2.5-3.5 4.2-6.5 5l-3.5 1-3.5-1C5.5 12.2 3.5 10.5 2 8z" fill="currentColor" opacity={0.85} />
      <path d="M12 14v6M9 20h6M8 15.5l4-1.5 4 1.5" />
    </svg>
  );
}

export function GladiusIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M19 3l2 2-9 9-2-2 9-9z" fill="currentColor" opacity={0.22} />
      <path d="M19 3l-9 9M21 5l-9 9M8 10l6 6M5 17l3-3M4 20l2-2M3 19l2 2" />
    </svg>
  );
}

export function ScutumIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5 4h14v11c0 3.5-3 5.5-7 6-4-.5-7-2.5-7-6V4z" fill="currentColor" opacity={0.2} />
      <path d="M5 4h14v11c0 3.5-3 5.5-7 6-4-.5-7-2.5-7-6V4z" />
      <circle cx="12" cy="11.5" r="2" fill="currentColor" />
      <path d="M12 4v5.5M12 13.5V21M5 11.5h5M14 11.5h5" />
    </svg>
  );
}

export function DenariusIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" opacity={0.2} />
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 8h4a3 3 0 0 1 0 6H9V8z" />
      <path d="M9 14h4a2.5 2.5 0 0 1 0 3H9" opacity={0.6} />
    </svg>
  );
}

export function WheatIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 21V6" />
      <path d="M12 17c-2.5 0-4.5-1.5-5-4 2.5 0 4.5 1.5 5 4zM12 17c2.5 0 4.5-1.5 5-4-2.5 0-4.5 1.5-5 4z" />
      <path d="M12 12.5c-2.2 0-4-1.2-4.5-3.5 2.2 0 4 1.2 4.5 3.5zM12 12.5c2.2 0 4-1.2 4.5-3.5-2.2 0-4 1.2-4.5 3.5z" />
      <path d="M12 8c-1.8 0-3-1-3.2-2.8 1.8 0 3 1 3.2 2.8zM12 8c1.8 0 3-1 3.2-2.8-1.8 0-3 1-3.2 2.8z" />
    </svg>
  );
}

export function LaurelIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M7 19c-2.5-2.2-3.5-5.8-2.8-9.5C4.8 6.5 6.8 4.4 9 3.5" />
      <path d="M17 19c2.5-2.2 3.5-5.8 2.8-9.5-.6-3-2.6-5.1-4.8-6" />
      <path d="M5 10l2.5 1M5.5 14l2.8-.5M19 10l-2.5 1M18.5 14l-2.8-.5M9 19l3-1.5 3 1.5" />
    </svg>
  );
}

export function SenateIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 9l9-5 9 5H3z" fill="currentColor" opacity={0.2} />
      <path d="M3 9l9-5 9 5H3zM5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 18h18M2 20.5h20" />
    </svg>
  );
}

export function ScrollIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M8 8.5h7M8 12h7M8 15.5h4.5" />
    </svg>
  );
}

export function FortressIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 20V7h3v3h3V7h4v3h3V7h3v13H4z" fill="currentColor" opacity={0.18} />
      <path d="M4 20V7h3v3h3V7h4v3h3V7h3v13H4zM10 20v-5h4v5" />
    </svg>
  );
}

export function AqueductIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M2 6h20M2 9h20M4 9v10M12 9v10M20 9v10" />
      <path d="M4 15a4 4 0 0 1 8 0M12 15a4 4 0 0 1 8 0" />
    </svg>
  );
}

export function MarketIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 9l2-5h14l2 5H3z" fill="currentColor" opacity={0.2} />
      <path d="M3 9l2-5h14l2 5H3zM5 9v11h14V9M9 13h6" />
    </svg>
  );
}

export function PortIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="5.5" r="2" />
      <path d="M12 7.5v12M8 11h8M5 14c0 3.5 3.1 6 7 6s7-2.5 7-6" />
    </svg>
  );
}

export function BarracksIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 19l9-12 9 12H3z" fill="currentColor" opacity={0.2} />
      <path d="M3 19l9-12 9 12H3zM12 7V4M12 12v7M9.5 19l2.5-4 2.5 4" />
    </svg>
  );
}

export function FarmIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 20l4-9 4 9M12 11h8M15 20V7a2 2 0 0 1 4 0v13M3 20h18" />
    </svg>
  );
}

export function TempleIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 10l8-6 8 6H4z" fill="currentColor" opacity={0.2} />
      <path d="M4 10l8-6 8 6H4zM6 10v8M12 10v8M18 10v8M3 18h18M4 20h16" />
    </svg>
  );
}

export function AmphitheaterIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <ellipse cx="12" cy="12" rx="9" ry="5.5" />
      <path d="M3 12v4c0 2.8 4 5 9 5s9-2.2 9-5v-4M7.5 17v3M12 17.5V21M16.5 17v3" />
    </svg>
  );
}

export function RoadIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M8 4L3 20M16 4l5 16M12 6v3M12 12v3M12 18v2" />
    </svg>
  );
}

export function CavalryIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M16 6l2-2 1 3c1.5 1.5 2 3.5 1 6l-2 1v6h-2v-5H9v5H7v-7l2-3 4-1 3-3z" fill="currentColor" opacity={0.18} />
      <path d="M7 20v-7l2-3 4-1 3-3 2-2 1 3c1.5 1.5 2 3.5 1 6l-2 1v6M9 20v-5h7" />
    </svg>
  );
}

export function ArcherIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M7 4c6 2.5 8.5 8 8.5 8S13 17.5 7 20" />
      <path d="M7 4v16M4 12h16M17 9l3 3-3 3" />
    </svg>
  );
}

export function SpearIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5 19L19 5M15 4l5 1-1 5" />
    </svg>
  );
}

export function ElephantIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5 19v-7a5 5 0 0 1 5-5h4a4 4 0 0 1 4 4v2c0 2-1.5 3.5-3.5 3.5H13V19M9 14v5M16 12c2 0 3.5 1.5 3.5 3.5V18" />
    </svg>
  );
}

export function SiegeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="8" cy="18" r="2.5" />
      <circle cx="16" cy="18" r="2.5" />
      <path d="M5 15.5h14M10 15.5L17 5M14 5h5M7 10l5 2" />
    </svg>
  );
}

export function SeasonIcon({ season, size = 18 }: { season: string; size?: number }) {
  if (season === 'verao') {
    return (
      <svg {...base(size)}>
        <circle cx="12" cy="12" r="4" fill="currentColor" opacity={0.35} />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
      </svg>
    );
  }
  if (season === 'outono') {
    return (
      <svg {...base(size)}>
        <path d="M18 4c-5 0-12 3-12 11 0 2 1 4 3 5 8 0 11-7 11-12a4 4 0 0 0-2-4z" fill="currentColor" opacity={0.25} />
        <path d="M18 4c-5 0-12 3-12 11 0 2 1 4 3 5 8 0 11-7 11-12a4 4 0 0 0-2-4zM5 20l9-9" />
      </svg>
    );
  }
  if (season === 'inverno') {
    return (
      <svg {...base(size)}>
        <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1" />
      </svg>
    );
  }
  return (
    <svg {...base(size)}>
      <path d="M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7zM12 13c0-3.5 3-6.5 7-6.5 0 3.5-3 6.5-7 6.5z" fill="currentColor" opacity={0.2} />
      <path d="M12 21V11M12 11C12 7 9 4 5 4c0 4 3 7 7 7zM12 13c0-3.5 3-6.5 7-6.5 0 3.5-3 6.5-7 6.5z" />
    </svg>
  );
}

export function BuildingIcon({ id, size = 18 }: { id: string; size?: number }) {
  switch (id) {
    case 'estradas': return <RoadIcon size={size} />;
    case 'aquedutos': return <AqueductIcon size={size} />;
    case 'mercados': return <MarketIcon size={size} />;
    case 'portos': return <PortIcon size={size} />;
    case 'quarteis': return <BarracksIcon size={size} />;
    case 'muralhas': return <FortressIcon size={size} />;
    case 'fazendas': return <FarmIcon size={size} />;
    case 'templos': return <TempleIcon size={size} />;
    case 'anfiteatros': return <AmphitheaterIcon size={size} />;
    default: return <TempleIcon size={size} />;
  }
}

export function HeavyArmorIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M7 5l5-2 5 2 2 4-2 2v8H7v-8L5 9l2-4z" fill="currentColor" opacity={0.22} />
      <path d="M7 5l5-2 5 2 2 4-2 2v8H7v-8L5 9l2-4z" />
      <path d="M7 10h10M7 14h10M12 3v16" />
    </svg>
  );
}

export function CrossedSwordsIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 20l5-5M5 4l14 14M19 4L5 18M20 20l-5-5" />
      <path d="M14 4h5v5M5 9V4h5" opacity={0.65} />
    </svg>
  );
}

export function PeaceOliveIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5 19c4-6 8-10 14-14" />
      <path d="M11 13c-1-3 1-5 4-5-1 3-2 4-4 5zM14 10c3-1 5 1 5 4-3-1-4-2-5-4zM8 16c-1-2.5.5-4.5 3-4.5-.5 2.5-1.5 3.5-3 4.5z" fill="currentColor" opacity={0.28} />
    </svg>
  );
}

export function HandshakeIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 12l4-4 4 2 4-2 6 5-3 4-4-2-3 3-3-3-2 2-3-5z" fill="currentColor" opacity={0.18} />
      <path d="M3 12l4-4 4 2 4-2 6 5-3 4-4-2-3 3-3-3-2 2-3-5z" />
    </svg>
  );
}

export function TributeCoinIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <ellipse cx="12" cy="8" rx="7" ry="3" fill="currentColor" opacity={0.22} />
      <ellipse cx="12" cy="8" rx="7" ry="3" />
      <path d="M5 8v4c0 1.7 3.1 3 7 3s7-1.3 7-3V8M5 12v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4" />
    </svg>
  );
}

export function TorchIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 3c2 2.5 3 4.5 1.8 6.5-.8 1.3-2.8 1.3-3.6 0C9 7.5 10 5.5 12 3z" fill="currentColor" opacity={0.45} />
      <path d="M9 11h6l-1.5 4h-3L9 11zM12 15v6M9.5 21h5" />
    </svg>
  );
}

export function ChariotIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="8" cy="17" r="3" />
      <path d="M5 17H2M11 17h3l2-5-2-4H9l-1 4h7M14 8l4-2 2 3-2 4h-3M16 13v4M19 13v4" />
    </svg>
  );
}

export function PraetorianIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6l7-3z" fill="currentColor" opacity={0.22} />
      <path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6l7-3z" />
      <path d="M12 7v8M8.5 10.5L12 8l3.5 2.5M9.5 14h5" />
    </svg>
  );
}

export function HornIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 15c2 4 9 5 13 1l3-9-4 2c-1 5-6 7-10 4L4 15z" fill="currentColor" opacity={0.2} />
      <path d="M4 15c2 4 9 5 13 1l3-9-4 2c-1 5-6 7-10 4L4 15z" />
      <path d="M18 4l3-1M20 7l2 1" />
    </svg>
  );
}

export function FlameIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 2c3 4 6 6.5 6 11a6 6 0 0 1-12 0c0-3 1.5-5.5 3.5-7.5 0 2 1 3 2.5 3C11 6.5 11.5 4.5 12 2z" fill="currentColor" opacity={0.28} />
      <path d="M12 2c3 4 6 6.5 6 11a6 6 0 0 1-12 0c0-3 1.5-5.5 3.5-7.5 0 2 1 3 2.5 3C11 6.5 11.5 4.5 12 2z" />
    </svg>
  );
}

export function UnitIcon({ typeId, size = 18 }: { typeId: string; size?: number }) {
  switch (typeId) {
    case 'legionarios':
      return <ScutumIcon size={size} />;
    case 'guarda_pretoriana':
      return <PraetorianIcon size={size} />;
    case 'infantaria_pesada':
    case 'guerreiros_jurados':
      return <HeavyArmorIcon size={size} />;
    case 'infantaria_leve':
    case 'auxiliares':
      return <GladiusIcon size={size} />;
    case 'arqueiros':
      return <ArcherIcon size={size} />;
    case 'cavalaria':
    case 'companheiros_reais':
    case 'catafractarios':
      return <CavalryIcon size={size} />;
    case 'carros_guerra':
      return <ChariotIcon size={size} />;
    case 'lanceiros':
    case 'batalhao_sagrado':
      return <SpearIcon size={size} />;
    case 'elefantes_guerra':
      return <ElephantIcon size={size} />;
    case 'maquinas_cerco':
      return <SiegeIcon size={size} />;
    default:
      return <ScutumIcon size={size} />;
  }
}

export function PauseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <rect x="6" y="4" width="4" height="16" fill="currentColor" />
      <rect x="14" y="4" width="4" height="16" fill="currentColor" />
    </svg>
  );
}

export function PlayIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M6 4l14 8-14 8V4z" fill="currentColor" />
    </svg>
  );
}

export function SaveIcon({ size = 18, ...props }: IconProps) {
  // Códice / pergaminho selado com lacre imperial (substitui o ícone anacrônico de disquete)
  return (
    <svg {...base(size)} {...props}>
      <path d="M6 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="currentColor" opacity={0.14} />
      <path d="M6 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M8 8.5h6M8 12h4.5" />
      <circle cx="15.5" cy="15.5" r="3" fill="currentColor" opacity={0.85} />
      <path d="M14.5 18.2l-1 2.8 2-1.2 2 1.2-1-2.8" />
    </svg>
  );
}

export function SettingsIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M2 12h3M19 12h3M4.9 19.1l2.2-2.2M16.9 7.1l2.2-2.2" />
    </svg>
  );
}

export function CompassIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" fill="currentColor" opacity={0.35} />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2" />
    </svg>
  );
}

export function FlagIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M5 3v18M5 4h12l-2.5 4L17 12H5" fill="currentColor" opacity={0.25} />
      <path d="M5 3v18M5 4h12l-2.5 4L17 12H5" />
    </svg>
  );
}

export function CrownIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M3 17l2-10 4.5 4.5L12 5l2.5 6.5L19 7l2 10H3z" fill="currentColor" opacity={0.22} />
      <path d="M3 17l2-10 4.5 4.5L12 5l2.5 6.5L19 7l2 10H3zM4 20h16" />
    </svg>
  );
}

export function RevoltIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 3L2 20h20L12 3z" fill="currentColor" opacity={0.18} />
      <path d="M12 3L2 20h20L12 3zM12 9v5M12 17h.01" />
    </svg>
  );
}

export function FlankIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 18V9a4 4 0 0 1 4-4h10M15 2l4 3-4 3" />
      <path d="M20 18v-5a4 4 0 0 0-4-4" opacity={0.45} />
    </svg>
  );
}

export function SoundIcon({ enabled, size = 18 }: { enabled: boolean; size?: number }) {
  return (
    <svg {...base(size)}>
      <path d="M4 9h4l5-4v14l-5-4H4V9z" fill="currentColor" opacity={0.2} />
      <path d="M4 9h4l5-4v14l-5-4H4V9z" />
      {enabled ? (
        <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
      ) : (
        <path d="M16 9l5 6M21 9l-5 6" />
      )}
    </svg>
  );
}

export function CloseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function UsersIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 19a6 6 0 0 1 12 0" />
      <circle cx="17" cy="9" r="2.2" />
      <path d="M16 14a4.5 4.5 0 0 1 5 4.5" />
    </svg>
  );
}

export function ClepsydraIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M6 3h12M6 21h12" />
      <path d="M7.5 3c0 4.5 3.5 6.5 4.5 9-1 2.5-4.5 4.5-4.5 9" />
      <path d="M16.5 3c0 4.5-3.5 6.5-4.5 9 1 2.5 4.5 4.5 4.5 9" />
      <path d="M9.5 18.5h5L12 15l-2.5 3.5z" fill="currentColor" opacity={0.35} />
      <path d="M9.2 6h5.6" opacity={0.65} />
    </svg>
  );
}

export function DownloadIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 4v11M7.5 11.5L12 16l4.5-4.5" />
      <path d="M4 20h16" />
    </svg>
  );
}

export function UploadIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 16V5M7.5 9.5L12 5l4.5 4.5" />
      <path d="M4 20h16" />
    </svg>
  );
}

export function CompareIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M4 6h7M4 12h16M13 18h7" />
      <path d="M11 4v4M13 16v4" />
      <circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="18" r="1.5" />
    </svg>
  );
}

export function CollapseIcon({ collapsed, size = 16 }: { collapsed: boolean; size?: number }) {
  return (
    <svg {...base(size)}>
      <rect x="3" y="4" width="18" height="16" rx="1.5" opacity={0.3} />
      {collapsed ? (
        <path d="M14 8l-4 4 4 4M18 6v12" />
      ) : (
        <path d="M10 8l4 4-4 4M18 6v12" />
      )}
    </svg>
  );
}

