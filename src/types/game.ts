export type Currency = 'BRL' | 'USD';

export interface StoreInfo {
  storeID: string;
  storeName: string;
  isActive: number;
}

export interface DealItem {
  dealID: string;
  gameID: string;
  title: string;
  storeID: string;
  salePrice: number;
  normalPrice: number;
  savings: number;
  metacriticScore: number;
  steamRatingPercent: number;
  steamRatingCount: number;
  steamRatingText: string;
  steamAppID: string | null;
  dealRating: number;
  thumb: string;
}

export interface SearchGameItem {
  gameID: string;
  steamAppID: string | null;
  cheapest: number;
  cheapestDealID: string;
  external: string;
  thumb: string;
}

export interface GameStoreOffer {
  storeID: string;
  dealID: string;
  price: number;
  retailPrice: number;
  savings: number;
}

export interface GameDetailData {
  gameID: string;
  title: string;
  steamAppID: string | null;
  thumb: string;
  cheapestPriceEver: {
    price: number;
    date: number; // unix timestamp in seconds
  };
  deals: GameStoreOffer[];
}

export interface ParsedRequirements {
  os?: string;
  cpu?: string;
  ram?: string;
  gpu?: string;
  storage?: string;
  rawLines: string[];
}

export interface SteamAppDetails {
  shortDescription: string;
  developers: string[];
  publishers: string[];
  releaseDate: string;
  genres: string[];
  headerImage: string;
  metacriticScore: number | null;
  minRequirements: ParsedRequirements | null;
  recRequirements: ParsedRequirements | null;
}

export interface WishlistItem {
  gameID: string;
  title: string;
  steamAppID: string | null;
  thumb: string;
  targetUSD: number;
  currentUSD: number;
  storeID?: string;
  dealID?: string;
  addedAt: number;
}
