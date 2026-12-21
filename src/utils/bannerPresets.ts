export interface BannerPreset {
  id: string;
  label: string;
  /** CSS background value for sleek default card banners */
  background: string;
  /** Optional subtle SVG pattern overlay */
  overlay?: string;
}

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'preset:aurora',
    label: 'Aurora',
    background:
      'radial-gradient(circle at 15% 20%, #38bdf8 0%, transparent 55%), radial-gradient(circle at 85% 25%, #818cf8 0%, transparent 55%), linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)',
  },
  {
    id: 'preset:sunset',
    label: 'Sunset',
    background:
      'radial-gradient(circle at 80% 15%, #fde047 0%, transparent 45%), radial-gradient(circle at 20% 80%, #ec4899 0%, transparent 55%), linear-gradient(135deg, #f97316 0%, #be123c 100%)',
  },
  {
    id: 'preset:ocean',
    label: 'Ocean',
    background:
      'radial-gradient(circle at 85% 20%, #2dd4bf 0%, transparent 50%), radial-gradient(circle at 15% 85%, #0284c7 0%, transparent 55%), linear-gradient(135deg, #0f172a 0%, #0369a1 100%)',
  },
  {
    id: 'preset:emerald',
    label: 'Emerald',
    background:
      'radial-gradient(circle at 80% 20%, #4ade80 0%, transparent 50%), radial-gradient(circle at 20% 80%, #0d9488 0%, transparent 55%), linear-gradient(135deg, #064e3b 0%, #047857 100%)',
  },
  {
    id: 'preset:carbon',
    label: 'Carbon',
    background:
      'radial-gradient(circle at 85% 15%, rgba(255,255,255,0.16) 0%, transparent 45%), repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 6px, transparent 6px, transparent 12px), linear-gradient(135deg, #18181b 0%, #09090b 100%)',
  },
  {
    id: 'preset:prism',
    label: 'Prism',
    background:
      'radial-gradient(circle at 20% 25%, #c084fc 0%, transparent 50%), radial-gradient(circle at 85% 75%, #38bdf8 0%, transparent 50%), linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
  },
  {
    id: 'preset:gold',
    label: 'Gold',
    background:
      'radial-gradient(circle at 80% 15%, #fef08a 0%, transparent 45%), radial-gradient(circle at 15% 85%, #b45309 0%, transparent 55%), linear-gradient(135deg, #d97706 0%, #78350f 100%)',
  },
  {
    id: 'preset:crimson',
    label: 'Crimson',
    background:
      'radial-gradient(circle at 80% 20%, #fb7185 0%, transparent 50%), radial-gradient(circle at 15% 80%, #991b1b 0%, transparent 55%), linear-gradient(135deg, #dc2626 0%, #450a0a 100%)',
  },
];

export function isPresetBanner(value?: string | null): boolean {
  return Boolean(value && value.startsWith('preset:'));
}

export function isUploadedBanner(value?: string | null): boolean {
  return Boolean(value && (value.startsWith('data:image/') || value.startsWith('http')));
}

export function getBannerStyle(
  bannerValue: string | null | undefined,
  fallbackColor: string
): React.CSSProperties {
  if (bannerValue && isPresetBanner(bannerValue)) {
    const found = BANNER_PRESETS.find((p) => p.id === bannerValue);
    if (found) {
      return { background: found.background };
    }
  }
  if (bannerValue && isUploadedBanner(bannerValue)) {
    return {
      backgroundImage: `linear-gradient(180deg, rgba(15,23,42,0.45) 0%, rgba(15,23,42,0.58) 100%), url("${bannerValue}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  }
  return {
    background: `linear-gradient(135deg, ${fallbackColor}, ${fallbackColor}dd)`,
  };
}
