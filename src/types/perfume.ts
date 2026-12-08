export type FragranceFamily = 'all' | 'oriental' | 'floral' | 'citrus' | 'woody';

export type BottleSilhouette = 'faceted' | 'architectural' | 'apothecary' | 'alabaster';

export type MetalFinish = 'gold' | 'rosegold' | 'platinum' | 'bronze';

export type SeasonMood = 'evening' | 'daily' | 'warm' | 'cool';

export interface OlfactoryLayer {
  tier: 'top' | 'heart' | 'base';
  title: string;
  notes: string[];
  description: string;
}

export interface PerfumeItem {
  id: string;
  name: string;
  subtitle: string;
  family: Exclude<FragranceFamily, 'all'>;
  familyLabel: string;
  concentration: string;
  concentrationPercent: number;
  volumeOptions: { ml: number; priceUzs: number }[];
  longevityHours: string;
  sillage: string;
  origin: string;
  moods: SeasonMood[];
  description: string;
  imageUrl?: string;
  silhouette: BottleSilhouette;
  liquidColor: string;
  glassTint: string;
  accentHex: string;
  defaultFinish: MetalFinish;
  pyramid: {
    top: string[];
    heart: string[];
    base: string[];
  };
  tag?: string;
}

export interface CartEntry {
  key: string;
  perfumeId: string;
  name: string;
  ml: number;
  priceUzs: number;
  quantity: number;
  engraving?: string;
  accentHex: string;
  imageUrl?: string;
}

export interface OrderReceipt {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: 'naqd' | 'payme' | 'click';
  totalUzs: number;
  itemsCount: number;
  createdAt: string;
}
