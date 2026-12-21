export type CardCategory =
  | 'grocery'
  | 'retail'
  | 'dining'
  | 'fitness'
  | 'travel'
  | 'library'
  | 'entertainment'
  | 'other';

export type BarcodeFormat =
  | 'AUTO'
  | 'CODE128'
  | 'EAN13'
  | 'EAN8'
  | 'UPC'
  | 'CODE39'
  | 'ITF'
  | 'QR';

export type CardDisplayMode = 'barcode' | 'photo';

export type SortOption = 'recent' | 'name' | 'newest' | 'favorites';

export interface MembershipCard {
  id: string;
  name: string;
  displayMode: CardDisplayMode;
  barcodeNumber: string;
  barcodeFormat: BarcodeFormat;
  photoDataUrl?: string | null;
  backPhotoDataUrl?: string | null;
  color: string;
  category: CardCategory;
  memberTier?: string | null;
  notes?: string | null;
  expirationDate?: string | null;
  isFavorite: boolean;
  useCount: number;
  lastUsedAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface CategoryMeta {
  id: CardCategory;
  label: string;
  color: string;
}

export const CARD_CATEGORIES: CategoryMeta[] = [
  { id: 'grocery', label: 'Grocery', color: '#16A34A' },
  { id: 'retail', label: 'Retail', color: '#2563EB' },
  { id: 'dining', label: 'Dining & Coffee', color: '#D97706' },
  { id: 'fitness', label: 'Fitness & Gym', color: '#7C3AED' },
  { id: 'travel', label: 'Travel & Transit', color: '#0284C7' },
  { id: 'library', label: 'Library & ID', color: '#0F766E' },
  { id: 'entertainment', label: 'Entertainment', color: '#DB2777' },
  { id: 'other', label: 'Other', color: '#475569' },
];

export const CARD_COLORS = [
  '#2563EB', // Google Blue
  '#1D4ED8', // Deep Royal
  '#DC2626', // Crimson
  '#16A34A', // Emerald
  '#059669', // Teal Green
  '#D97706', // Amber
  '#EA580C', // Sunset Orange
  '#7C3AED', // Violet
  '#DB2777', // Magenta
  '#0284C7', // Sky
  '#0F172A', // Obsidian
  '#475569', // Slate
];

export interface BrandPreset {
  name: string;
  color: string;
  category: CardCategory;
  defaultFormat: BarcodeFormat;
}

export const POPULAR_BRANDS: BrandPreset[] = [
  { name: 'Costco', color: '#DC2626', category: 'grocery', defaultFormat: 'AUTO' },
  { name: 'Starbucks', color: '#059669', category: 'dining', defaultFormat: 'QR' },
  { name: 'Target Circle', color: '#DC2626', category: 'retail', defaultFormat: 'AUTO' },
  { name: 'IKEA Family', color: '#1D4ED8', category: 'retail', defaultFormat: 'AUTO' },
  { name: 'Planet Fitness', color: '#7C3AED', category: 'fitness', defaultFormat: 'AUTO' },
  { name: 'Public Library', color: '#0F766E', category: 'library', defaultFormat: 'CODE128' },
  { name: 'Sephora', color: '#0F172A', category: 'retail', defaultFormat: 'AUTO' },
  { name: 'Scene+', color: '#DB2777', category: 'entertainment', defaultFormat: 'AUTO' },
  { name: 'Aeroplan', color: '#0284C7', category: 'travel', defaultFormat: 'AUTO' },
  { name: 'PC Optimum', color: '#EA580C', category: 'grocery', defaultFormat: 'AUTO' },
];

export const BARCODE_FORMATS: { id: BarcodeFormat; label: string; hint: string }[] = [
  { id: 'AUTO', label: 'Auto-Detect (Best)', hint: 'Automatically picks UPC, EAN, or Code 128' },
  { id: 'CODE128', label: 'Code 128', hint: 'Universal alphanumeric barcode (most cards)' },
  { id: 'QR', label: 'QR Code', hint: '2D square code for modern apps & passes' },
  { id: 'UPC', label: 'UPC-A (12 digits)', hint: 'Standard North American retail barcode' },
  { id: 'EAN13', label: 'EAN-13 (13 digits)', hint: 'International retail & loyalty barcode' },
  { id: 'EAN8', label: 'EAN-8 (8 digits)', hint: 'Compact 8-digit barcode' },
  { id: 'CODE39', label: 'Code 39', hint: 'Uppercase letters, digits & symbols' },
  { id: 'ITF', label: 'ITF (Even digits)', hint: 'Numeric-only interleaved barcode' },
];

export function getCategoryMeta(category: CardCategory): CategoryMeta {
  return CARD_CATEGORIES.find((c) => c.id === category) || CARD_CATEGORIES[CARD_CATEGORIES.length - 1];
}
