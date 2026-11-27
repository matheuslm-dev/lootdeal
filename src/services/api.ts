import {
  DealItem,
  GameDetailData,
  ParsedRequirements,
  SearchGameItem,
  SteamAppDetails,
  StoreInfo,
} from '@/types/game';

const CHEAPSHARK_BASE = 'https://www.cheapshark.com/api/1.0';
const STEAM_APP_DETAILS = 'https://store.steampowered.com/api/appdetails';
const STEAM_REVIEWS_URL = 'https://store.steampowered.com/appreviews';
const AWESOME_API_BRL = 'https://economia.awesomeapi.com.br/json/last/USD-BRL';

const API_HEADERS: Record<string, string> = {
  Accept: 'application/json',
  'User-Agent': 'LootDealApp/1.0 (https://lootdeal.app)',
};

function apiFetch(url: string) {
  return fetch(url, { headers: API_HEADERS });
}

export function getHighResCoverUrl(steamAppID: string | null | undefined, fallbackThumb?: string): string {
  if (steamAppID) {
    return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppID}/header.jpg`;
  }
  return fallbackThumb || '';
}

export function getDealRedirectUrl(
  dealID: string,
  options?: { storeID?: string; steamAppID?: string | null; title?: string }
): string {
  const storeID = options?.storeID;
  const steamAppID = options?.steamAppID;
  const q = options?.title ? encodeURIComponent(options.title) : '';

  // Direct store links (avoids CheapShark landing page)
  if (storeID === '1') {
    if (steamAppID) return `https://store.steampowered.com/app/${steamAppID}/`;
    if (q) return `https://store.steampowered.com/search/?term=${q}`;
  }
  if (storeID === '25' && q) {
    return `https://store.epicgames.com/pt-BR/browse?q=${q}`;
  }
  if (storeID === '7' && q) {
    return `https://www.gog.com/en/games?query=${q}`;
  }
  if (storeID === '15' && q) {
    return `https://www.fanatical.com/en/search?search=${q}`;
  }
  if (storeID === '11' && q) {
    return `https://www.humblebundle.com/store/search?search=${q}`;
  }
  if (storeID === '3' && q) {
    return `https://www.greenmangaming.com/search?query=${q}`;
  }
  if (storeID === '2' && q) {
    return `https://www.gamersgate.com/games/?query=${q}`;
  }
  if (storeID === '13' && q) {
    return `https://store.ubisoft.com/search?q=${q}`;
  }
  if (storeID === '27' && q) {
    return `https://us.gamesplanet.com/search?query=${q}`;
  }
  if (storeID === '21' && q) {
    return `https://www.indiegala.com/search/${q}/store-games`;
  }

  // Fallback for other stores: dealID from CheapShark is already URL-encoded
  return `https://www.cheapshark.com/redirect?dealID=${dealID}`;
}

export async function fetchUsdToBrlRate(): Promise<number> {
  try {
    const res = await apiFetch(AWESOME_API_BRL);
    if (!res.ok) return 5.75;
    const data = await res.json();
    const bid = parseFloat(data?.USDBRL?.bid);
    return Number.isFinite(bid) && bid > 1 ? bid : 5.75;
  } catch {
    return 5.75;
  }
}

export async function fetchStores(): Promise<Record<string, StoreInfo>> {
  const res = await apiFetch(`${CHEAPSHARK_BASE}/stores`);
  if (!res.ok) throw new Error('Falha ao carregar lojas');
  const list: StoreInfo[] = await res.json();
  const map: Record<string, StoreInfo> = {};
  for (const s of list) {
    map[s.storeID] = s;
  }
  return map;
}

export interface FetchDealsParams {
  pageNumber?: number;
  pageSize?: number;
  storeID?: string;
  upperPrice?: number;
  metacritic?: number;
  sortBy?: 'Deal Rating' | 'Savings' | 'Price' | 'Metacritic' | 'Recent';
  onSale?: boolean;
}

export async function fetchDeals(params: FetchDealsParams = {}): Promise<DealItem[]> {
  const query = new URLSearchParams();
  query.set('pageNumber', String(params.pageNumber ?? 0));
  query.set('pageSize', String(params.pageSize ?? 25));
  query.set('onSale', params.onSale === false ? '0' : '1');
  query.set('sortBy', params.sortBy ?? 'Deal Rating');
  if (params.storeID) query.set('storeID', params.storeID);
  if (params.upperPrice) query.set('upperPrice', String(params.upperPrice));
  if (params.metacritic) query.set('metacritic', String(params.metacritic));

  const res = await apiFetch(`${CHEAPSHARK_BASE}/deals?${query.toString()}`);
  if (!res.ok) throw new Error('Falha ao carregar ofertas');
  const raw = await res.json();

  return (raw as any[]).map((d) => ({
    dealID: String(d.dealID),
    gameID: String(d.gameID),
    title: String(d.title),
    storeID: String(d.storeID),
    salePrice: parseFloat(d.salePrice) || 0,
    normalPrice: parseFloat(d.normalPrice) || 0,
    savings: parseFloat(d.savings) || 0,
    metacriticScore: parseInt(d.metacriticScore, 10) || 0,
    steamRatingPercent: parseInt(d.steamRatingPercent, 10) || 0,
    steamRatingCount: parseInt(d.steamRatingCount, 10) || 0,
    steamRatingText: d.steamRatingText ? String(d.steamRatingText) : '',
    steamAppID: d.steamAppID ? String(d.steamAppID) : null,
    dealRating: parseFloat(d.dealRating) || 0,
    thumb: String(d.thumb || ''),
  }));
}

export async function searchGames(title: string): Promise<SearchGameItem[]> {
  const trimmed = title.trim();
  if (!trimmed) return [];
  const res = await apiFetch(`${CHEAPSHARK_BASE}/games?title=${encodeURIComponent(trimmed)}&limit=25`);
  if (!res.ok) throw new Error('Falha ao buscar jogos');
  const raw = await res.json();

  return (raw as any[]).map((g) => ({
    gameID: String(g.gameID),
    steamAppID: g.steamAppID ? String(g.steamAppID) : null,
    cheapest: parseFloat(g.cheapest) || 0,
    cheapestDealID: String(g.cheapestDealID || ''),
    external: String(g.external || ''),
    thumb: String(g.thumb || ''),
  }));
}

export async function fetchGameDetail(gameID: string): Promise<GameDetailData> {
  const res = await apiFetch(`${CHEAPSHARK_BASE}/games?id=${encodeURIComponent(gameID)}`);
  if (!res.ok) throw new Error('Falha ao carregar detalhes do jogo');
  const raw = await res.json();

  return {
    gameID,
    title: String(raw?.info?.title || 'Jogo'),
    steamAppID: raw?.info?.steamAppID ? String(raw.info.steamAppID) : null,
    thumb: String(raw?.info?.thumb || ''),
    cheapestPriceEver: {
      price: parseFloat(raw?.cheapestPriceEver?.price) || 0,
      date: Number(raw?.cheapestPriceEver?.date) || 0,
    },
    deals: ((raw?.deals as any[]) || [])
      .map((d) => ({
        storeID: String(d.storeID),
        dealID: String(d.dealID),
        price: parseFloat(d.price) || 0,
        retailPrice: parseFloat(d.retailPrice) || 0,
        savings: parseFloat(d.savings) || 0,
      }))
      .sort((a, b) => a.price - b.price),
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&reg;/g, '')
    .replace(/&trade;/g, '')
    .replace(/&copy;/g, '');
}

function parseSteamRequirementsHtml(html?: string): ParsedRequirements | null {
  if (!html || typeof html !== 'string') return null;

  const normalized = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '');

  const lines = decodeHtmlEntities(normalized)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(
      (line) =>
        line.length > 2 &&
        !/^(mínimos|recomendados|minimum|recommended):?$/i.test(line) &&
        !/^requer um processador/i.test(line) &&
        !/^requires a 64-bit/i.test(line)
    );

  if (lines.length === 0) return null;

  const parsed: ParsedRequirements = { rawLines: lines };

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).toLowerCase().trim();
    const value = line.slice(colonIdx + 1).trim();
    if (!value) continue;

    if (!parsed.os && (key === 'so' || key === 'os' || key.includes('sistema'))) {
      parsed.os = value;
    } else if (!parsed.cpu && (key.includes('processador') || key.includes('processor') || key === 'cpu')) {
      parsed.cpu = value;
    } else if (!parsed.ram && (key.includes('memória') || key.includes('memory') || key === 'ram')) {
      parsed.ram = value;
    } else if (
      !parsed.gpu &&
      (key.includes('placa de vídeo') ||
        key.includes('vídeo') ||
        key.includes('graphics') ||
        key.includes('gpu'))
    ) {
      parsed.gpu = value;
    } else if (
      !parsed.storage &&
      (key.includes('armazenamento') ||
        key.includes('espaço') ||
        key.includes('storage') ||
        key.includes('hard drive'))
    ) {
      parsed.storage = value;
    }
  }

  return parsed;
}

export async function fetchSteamAppDetails(steamAppID: string): Promise<SteamAppDetails | null> {
  try {
    const res = await apiFetch(`${STEAM_APP_DETAILS}?appids=${encodeURIComponent(steamAppID)}&l=portuguese`);
    if (!res.ok) return null;
    const json = await res.json();
    const entry = json?.[steamAppID];
    if (!entry?.success || !entry?.data) return null;

    const d = entry.data;
    const pcReq = d.pc_requirements;

    return {
      shortDescription: decodeHtmlEntities(String(d.short_description || '')),
      developers: Array.isArray(d.developers) ? d.developers : [],
      publishers: Array.isArray(d.publishers) ? d.publishers : [],
      releaseDate: d.release_date?.date ? String(d.release_date.date) : '',
      genres: Array.isArray(d.genres) ? d.genres.map((g: any) => String(g.description)) : [],
      headerImage: String(d.header_image || getHighResCoverUrl(steamAppID)),
      metacriticScore: typeof d.metacritic?.score === 'number' ? d.metacritic.score : null,
      minRequirements: parseSteamRequirementsHtml(pcReq?.minimum),
      recRequirements: parseSteamRequirementsHtml(pcReq?.recommended),
    };
  } catch {
    return null;
  }
}

export interface SteamReviewSummary {
  percent: number;
  totalReviews: number;
  label: string;
}

export async function fetchSteamReviewSummary(steamAppID: string): Promise<SteamReviewSummary | null> {
  try {
    const res = await apiFetch(
      `${STEAM_REVIEWS_URL}/${encodeURIComponent(steamAppID)}?json=1&language=all&purchase_type=all&num_per_page=0`
    );
    if (!res.ok) return null;
    const json = await res.json();
    const qs = json?.query_summary;
    if (!qs || !qs.total_reviews) return null;

    const percent = Math.round((qs.total_positive / qs.total_reviews) * 100);
    return {
      percent,
      totalReviews: Number(qs.total_reviews) || 0,
      label: translateSteamRating(String(qs.review_score_desc || '')),
    };
  } catch {
    return null;
  }
}

export function translateSteamRating(text: string): string {
  const map: Record<string, string> = {
    'Overwhelmingly Positive': 'Extremamente positivas',
    'Very Positive': 'Muito positivas',
    Positive: 'Positivas',
    'Mostly Positive': 'Ligeiramente positivas',
    Mixed: 'Neutras',
    'Mostly Negative': 'Ligeiramente negativas',
    Negative: 'Negativas',
    'Very Negative': 'Muito negativas',
    'Overwhelmingly Negative': 'Extremamente negativas',
  };
  return map[text] || text || 'Avaliações Steam';
}

export function formatReviewCount(count: number): string {
  if (!count) return 'Sem avaliações';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1).replace('.', ',')} mi avaliações`;
  if (count >= 1000) return `${Math.round(count / 1000)} mil avaliações`;
  return `${count} avaliações`;
}

export function formatMonthYear(unixSeconds: number): string {
  if (!unixSeconds) return '';
  const d = new Date(unixSeconds * 1000);
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return `${months[d.getMonth()]}/${d.getFullYear()}`;
}
