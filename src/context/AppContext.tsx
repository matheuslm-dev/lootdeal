import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { fetchGameDetail, fetchStores, fetchUsdToBrlRate } from '@/services/api';
import { AppTheme, ThemeId, THEMES } from '@/theme/colors';
import { Currency, StoreInfo, WishlistItem } from '@/types/game';
import { DEFAULT_PC_PROFILE, PcProfile } from '@/utils/pcCompatibility';

const WISHLIST_KEY = '@lootdeal:wishlist_v1';
const CURRENCY_KEY = '@lootdeal:currency_v1';
const THEME_KEY = '@lootdeal:theme_v1';
const RECENT_SEARCHES_KEY = '@lootdeal:recent_searches_v1';
const PC_PROFILE_KEY = '@lootdeal:pc_profile_v1';

interface AppContextValue {
  themeId: ThemeId;
  colors: AppTheme;
  setThemeId: (id: ThemeId) => void;
  currency: Currency;
  usdToBrl: number;
  toggleCurrency: () => void;
  setCurrency: (c: Currency) => void;
  formatPrice: (usd: number) => string;
  stores: Record<string, StoreInfo>;
  getStoreName: (storeID?: string) => string;
  wishlist: WishlistItem[];
  wishlistHitsCount: number;
  upsertWishlist: (item: Omit<WishlistItem, 'addedAt'>) => Promise<void>;
  removeWishlist: (gameID: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  refreshWishlistPrices: () => Promise<{ checked: number; hits: number }>;
  isCheckingWishlist: boolean;
  recentSearches: string[];
  addRecentSearch: (term: string) => void;
  removeRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  pcProfile: PcProfile;
  updatePcProfile: (next: PcProfile) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>('graphite');
  const [currency, setCurrencyState] = useState<Currency>('BRL');
  const [usdToBrl, setUsdToBrl] = useState<number>(5.75);
  const [stores, setStores] = useState<Record<string, StoreInfo>>({});
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [isCheckingWishlist, setIsCheckingWishlist] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [pcProfile, setPcProfile] = useState<PcProfile>(DEFAULT_PC_PROFILE);

  useEffect(() => {
    (async () => {
      try {
        const [
          savedWishlist,
          savedCurrency,
          savedTheme,
          savedSearches,
          savedPc,
          rate,
          storeMap,
        ] = await Promise.all([
          AsyncStorage.getItem(WISHLIST_KEY),
          AsyncStorage.getItem(CURRENCY_KEY),
          AsyncStorage.getItem(THEME_KEY),
          AsyncStorage.getItem(RECENT_SEARCHES_KEY),
          AsyncStorage.getItem(PC_PROFILE_KEY),
          fetchUsdToBrlRate(),
          fetchStores().catch(() => ({} as Record<string, StoreInfo>)),
        ]);

        if (savedWishlist) {
          const parsed = JSON.parse(savedWishlist);
          if (Array.isArray(parsed)) setWishlist(parsed);
        }
        if (savedCurrency === 'BRL' || savedCurrency === 'USD') {
          setCurrencyState(savedCurrency);
        }
        if (savedTheme && savedTheme in THEMES) {
          setThemeIdState(savedTheme as ThemeId);
        }
        if (savedSearches) {
          const parsed = JSON.parse(savedSearches);
          if (Array.isArray(parsed)) setRecentSearches(parsed);
        }
        if (savedPc) {
          const parsed = JSON.parse(savedPc);
          if (parsed && typeof parsed.ramGB === 'number') {
            setPcProfile({ ...DEFAULT_PC_PROFILE, ...parsed });
          }
        }
        setUsdToBrl(rate);
        setStores(storeMap);
      } catch {
        // Fallback defaults remain active
      }
    })();
  }, []);

  const persistWishlist = useCallback(async (next: WishlistItem[]) => {
    setWishlist(next);
    try {
      await AsyncStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors silently
    }
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    AsyncStorage.setItem(THEME_KEY, id).catch(() => {});
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    AsyncStorage.setItem(CURRENCY_KEY, c).catch(() => {});
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrencyState((prev) => {
      const next: Currency = prev === 'BRL' ? 'USD' : 'BRL';
      AsyncStorage.setItem(CURRENCY_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const formatPrice = useCallback(
    (usd: number) => {
      const safe = Number.isFinite(usd) ? Math.max(0, usd) : 0;
      if (currency === 'BRL') {
        return `R$ ${(safe * usdToBrl).toFixed(2).replace('.', ',')}`;
      }
      return `$${safe.toFixed(2)}`;
    },
    [currency, usdToBrl]
  );

  const getStoreName = useCallback(
    (storeID?: string) => {
      if (!storeID) return 'Loja PC';
      return stores[storeID]?.storeName || 'Loja PC';
    },
    [stores]
  );

  const upsertWishlist = useCallback(
    async (item: Omit<WishlistItem, 'addedAt'>) => {
      const next = [...wishlist];
      const idx = next.findIndex((w) => w.gameID === item.gameID);
      if (idx >= 0) {
        next[idx] = { ...next[idx], ...item };
      } else {
        next.unshift({ ...item, addedAt: Date.now() });
      }
      await persistWishlist(next);
    },
    [wishlist, persistWishlist]
  );

  const removeWishlist = useCallback(
    async (gameID: string) => {
      const next = wishlist.filter((w) => w.gameID !== gameID);
      await persistWishlist(next);
    },
    [wishlist, persistWishlist]
  );

  const clearWishlist = useCallback(async () => {
    await persistWishlist([]);
  }, [persistWishlist]);

  const refreshWishlistPrices = useCallback(async () => {
    if (wishlist.length === 0) return { checked: 0, hits: 0 };
    setIsCheckingWishlist(true);
    try {
      const updated = await Promise.all(
        wishlist.map(async (item) => {
          try {
            const detail = await fetchGameDetail(item.gameID);
            const best = detail.deals[0];
            if (best) {
              return {
                ...item,
                currentUSD: best.price,
                storeID: best.storeID,
                dealID: best.dealID,
              };
            }
            return item;
          } catch {
            return item;
          }
        })
      );
      await persistWishlist(updated);
      const hits = updated.filter((w) => w.currentUSD <= w.targetUSD).length;
      return { checked: updated.length, hits };
    } finally {
      setIsCheckingWishlist(false);
    }
  }, [wishlist, persistWishlist]);

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
      const next = [clean, ...filtered].slice(0, 6);
      AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const removeRecentSearch = useCallback((term: string) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    AsyncStorage.removeItem(RECENT_SEARCHES_KEY).catch(() => {});
  }, []);

  const updatePcProfile = useCallback((next: PcProfile) => {
    setPcProfile(next);
    AsyncStorage.setItem(PC_PROFILE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const wishlistHitsCount = useMemo(
    () => wishlist.filter((w) => w.currentUSD <= w.targetUSD).length,
    [wishlist]
  );

  const colors = THEMES[themeId];

  const value = useMemo<AppContextValue>(
    () => ({
      themeId,
      colors,
      setThemeId,
      currency,
      usdToBrl,
      toggleCurrency,
      setCurrency,
      formatPrice,
      stores,
      getStoreName,
      wishlist,
      wishlistHitsCount,
      upsertWishlist,
      removeWishlist,
      clearWishlist,
      refreshWishlistPrices,
      isCheckingWishlist,
      recentSearches,
      addRecentSearch,
      removeRecentSearch,
      clearRecentSearches,
      pcProfile,
      updatePcProfile,
    }),
    [
      themeId,
      colors,
      setThemeId,
      currency,
      usdToBrl,
      toggleCurrency,
      setCurrency,
      formatPrice,
      stores,
      getStoreName,
      wishlist,
      wishlistHitsCount,
      upsertWishlist,
      removeWishlist,
      clearWishlist,
      refreshWishlistPrices,
      isCheckingWishlist,
      recentSearches,
      addRecentSearch,
      removeRecentSearch,
      clearRecentSearches,
      pcProfile,
      updatePcProfile,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
