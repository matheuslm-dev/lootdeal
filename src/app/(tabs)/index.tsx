import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ArrowUpDown } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameCover } from '@/components/GameCover';
import { Skeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { fetchDeals, FetchDealsParams } from '@/services/api';
import { AppTheme } from '@/theme/colors';
import { DealItem } from '@/types/game';

type StoreFilterId = 'all' | '1' | '25' | '7' | '15' | '11';
type SortOptionId = 'rating' | 'savings' | 'price' | 'metacritic' | 'recent';

const STORE_FILTERS: { id: StoreFilterId; label: string }[] = [
  { id: 'all', label: 'Todas as lojas' },
  { id: '1', label: 'Steam' },
  { id: '25', label: 'Epic Games' },
  { id: '7', label: 'GOG' },
  { id: '15', label: 'Fanatical' },
  { id: '11', label: 'Humble' },
];

const SORT_OPTIONS: { id: SortOptionId; label: string }[] = [
  { id: 'rating', label: 'Destaques' },
  { id: 'savings', label: 'Maior desconto' },
  { id: 'price', label: 'Menor preço' },
  { id: 'metacritic', label: 'Nota 85+' },
  { id: 'recent', label: 'Mais recentes' },
];

const PAGE_SIZE = 25;

export default function DealsScreen() {
  const router = useRouter();
  const { currency, toggleCurrency, formatPrice, getStoreName, colors } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [storeFilter, setStoreFilter] = useState<StoreFilterId>('all');
  const [sortOption, setSortOption] = useState<SortOptionId>('rating');
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFetchingRef = useRef(false);

  const buildParams = useCallback(
    (pageNumber: number): FetchDealsParams => {
      const params: FetchDealsParams = {
        pageNumber,
        pageSize: PAGE_SIZE,
      };
      if (storeFilter !== 'all') {
        params.storeID = storeFilter;
      }
      if (sortOption === 'rating') {
        params.sortBy = 'Deal Rating';
      } else if (sortOption === 'savings') {
        params.sortBy = 'Savings';
      } else if (sortOption === 'price') {
        params.sortBy = 'Price';
      } else if (sortOption === 'metacritic') {
        params.metacritic = 85;
        params.sortBy = 'Metacritic';
      } else if (sortOption === 'recent') {
        params.sortBy = 'Recent';
      }
      return params;
    },
    [storeFilter, sortOption]
  );

  const loadInitial = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      isFetchingRef.current = true;

      try {
        const data = await fetchDeals(buildParams(0));
        const seen = new Set<string>();
        const unique = data.filter((item) => {
          if (seen.has(item.gameID)) return false;
          seen.add(item.gameID);
          return true;
        });
        setDeals(unique);
        setPage(0);
        setHasMore(data.length >= PAGE_SIZE);
      } catch {
        setError('Não foi possível carregar as ofertas. Verifique sua conexão.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        isFetchingRef.current = false;
      }
    },
    [buildParams]
  );

  const loadMore = useCallback(async () => {
    if (isFetchingRef.current || loading || loadingMore || !hasMore || error) return;
    isFetchingRef.current = true;
    setLoadingMore(true);

    try {
      const nextPage = page + 1;
      const data = await fetchDeals(buildParams(nextPage));
      if (data.length === 0) {
        setHasMore(false);
      } else {
        setDeals((prev) => {
          const seen = new Set(prev.map((d) => d.gameID));
          const additions = data.filter((item) => {
            if (seen.has(item.gameID)) return false;
            seen.add(item.gameID);
            return true;
          });
          return [...prev, ...additions];
        });
        setPage(nextPage);
        setHasMore(data.length >= PAGE_SIZE);
      }
    } catch {
      // Silently ignore pagination error; user can scroll again
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [buildParams, error, hasMore, loading, loadingMore, page]);

  useEffect(() => {
    loadInitial(false);
  }, [loadInitial]);

  const openGame = (deal: DealItem) => {
    Haptics.selectionAsync().catch(() => {});
    router.push({
      pathname: '/game/[id]',
      params: {
        id: deal.gameID,
        title: deal.title,
        steamAppID: deal.steamAppID || '',
        thumb: deal.thumb,
        metacritic: String(deal.metacriticScore || 0),
        steamPercent: String(deal.steamRatingPercent || 0),
        steamCount: String(deal.steamRatingCount || 0),
        steamText: deal.steamRatingText || '',
      },
    });
  };

  const showHero = storeFilter === 'all' && sortOption === 'rating' && deals.length > 0;
  const heroDeal = showHero ? deals[0] : null;
  const listData = heroDeal ? deals.slice(1) : deals;

  const renderSkeletonList = () => (
    <View style={{ paddingHorizontal: 16 }}>
      {storeFilter === 'all' && sortOption === 'rating' && (
        <View style={styles.skeletonHero}>
          <Skeleton height={164} borderRadius={0} />
          <View style={styles.heroFooter}>
            <View style={{ flex: 1, gap: 8 }}>
              <Skeleton width="65%" height={16} />
              <Skeleton width="42%" height={12} />
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Skeleton width={48} height={11} />
              <Skeleton width={64} height={16} />
            </View>
          </View>
        </View>
      )}
      {Array.from({ length: 6 }).map((_, idx) => (
        <View key={idx} style={styles.dealRow}>
          <Skeleton width={104} height={58} borderRadius={8} />
          <View style={{ flex: 1, gap: 7 }}>
            <Skeleton width="78%" height={14} />
            <Skeleton width="48%" height={11} />
            <Skeleton width="58%" height={10} />
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <Skeleton width={34} height={11} />
            <Skeleton width={58} height={14} />
          </View>
        </View>
      ))}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brandTitle}>LootDeal</Text>
          <Text style={styles.brandSub}>Ofertas de PC atualizadas agora</Text>
        </View>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            toggleCurrency();
          }}
          style={styles.currencyBtn}
        >
          <Text style={styles.currencyText}>{currency}</Text>
        </Pressable>
      </View>

      {/* Store Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersRow}
      >
        {STORE_FILTERS.map((s) => {
          const active = storeFilter === s.id;
          return (
            <Pressable
              key={s.id}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setStoreFilter(s.id);
              }}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {s.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Sort Bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortRow}
      >
        <View style={styles.sortIconWrap}>
          <ArrowUpDown size={12} color={colors.textMuted} />
        </View>
        {SORT_OPTIONS.map((opt) => {
          const active = sortOption === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setSortOption(opt.id);
              }}
              style={[styles.sortChip, active && styles.sortChipActive]}
            >
              <Text style={[styles.sortText, active && styles.sortTextActive]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {heroDeal && (
        <Pressable onPress={() => openGame(heroDeal)} style={styles.heroCard}>
          <View style={styles.heroImageWrap}>
            <GameCover
              steamAppID={heroDeal.steamAppID}
              thumb={heroDeal.thumb}
              style={styles.heroImage}
              borderRadius={0}
            />
            <View style={styles.heroTopBadges}>
              <View style={styles.heroTag}>
                <Text style={styles.heroTagText}>Destaque</Text>
              </View>
              <View style={styles.heroDiscountBadge}>
                <Text style={styles.heroDiscountText}>-{Math.round(heroDeal.savings)}%</Text>
              </View>
            </View>
          </View>
          <View style={styles.heroFooter}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.heroTitle} numberOfLines={1}>
                {heroDeal.title}
              </Text>
              <Text style={styles.heroMeta}>
                {getStoreName(heroDeal.storeID)}
                {heroDeal.metacriticScore > 0 ? `  /  Metacritic ${heroDeal.metacriticScore}` : ''}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.normalPriceStrike}>{formatPrice(heroDeal.normalPrice)}</Text>
              <Text style={styles.heroSalePrice}>{formatPrice(heroDeal.salePrice)}</Text>
            </View>
          </View>
        </Pressable>
      )}

      {!loading && listData.length > 0 && (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {showHero ? 'Ofertas em alta' : `${deals.length} ofertas carregadas`}
          </Text>
          <Text style={styles.sectionSub}>Menor preço hoje</Text>
        </View>
      )}
    </View>
  );

  const renderDealRow = ({ item }: { item: DealItem }) => {
    const pct = Math.round(item.savings);
    return (
      <Pressable onPress={() => openGame(item)} style={styles.dealRow}>
        <GameCover
          steamAppID={item.steamAppID}
          thumb={item.thumb}
          style={styles.rowCover}
          borderRadius={8}
        />
        <View style={styles.rowInfo}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {getStoreName(item.storeID)}
            {item.metacriticScore > 0 ? `  /  Nota ${item.metacriticScore}` : ''}
          </Text>
          {item.steamRatingPercent > 0 && (
            <View style={styles.rowRatingLine}>
              <View
                style={[
                  styles.ratingDot,
                  {
                    backgroundColor:
                      item.steamRatingPercent >= 80 ? colors.green : colors.amber,
                  },
                ]}
              />
              <Text style={styles.rowRatingText}>
                {item.steamRatingPercent}% positivas na Steam
              </Text>
            </View>
          )}
        </View>
        <View style={styles.rowPriceCol}>
          {pct > 0 && <Text style={styles.rowDiscount}>-{pct}%</Text>}
          {item.normalPrice > item.salePrice && (
            <Text style={styles.normalPriceStrike}>{formatPrice(item.normalPrice)}</Text>
          )}
          <Text style={styles.rowSalePrice}>{formatPrice(item.salePrice)}</Text>
        </View>
      </Pressable>
    );
  };

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={colors.textMuted} />
          <Text style={styles.footerText}>Carregando mais ofertas...</Text>
        </View>
      );
    }
    if (!hasMore && deals.length > 0) {
      return (
        <View style={styles.footerLoader}>
          <Text style={styles.footerText}>Fim das ofertas neste filtro</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {loading && deals.length === 0 ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ paddingHorizontal: 16 }}>{renderHeader()}</View>
          {renderSkeletonList()}
        </ScrollView>
      ) : error ? (
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: 16 }}>{renderHeader()}</View>
          <View style={styles.centerBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => loadInitial(false)} style={styles.retryBtn}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item) => item.dealID}
          renderItem={renderDealRow}
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.errorText}>Nenhuma oferta encontrada com esses filtros.</Text>
            </View>
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.45}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadInitial(true)}
              tintColor={colors.textPrimary}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const createStyles = (c: AppTheme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: c.bg,
    },
    listContent: {
      paddingHorizontal: 16,
      paddingBottom: 28,
    },
    headerBlock: {
      paddingTop: 8,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    brandTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      letterSpacing: -0.4,
    },
    brandSub: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    currencyBtn: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    currencyText: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textPrimary,
    },
    filtersRow: {
      gap: 8,
      paddingBottom: 10,
    },
    filterChip: {
      paddingHorizontal: 13,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    filterChipActive: {
      backgroundColor: c.actionPrimaryBg,
      borderColor: c.actionPrimaryBg,
    },
    filterText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textSecondary,
    },
    filterTextActive: {
      color: c.actionPrimaryText,
      fontWeight: '600',
    },
    sortRow: {
      gap: 6,
      paddingBottom: 16,
      alignItems: 'center',
    },
    sortIconWrap: {
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sortChip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: c.borderSubtle,
    },
    sortChipActive: {
      backgroundColor: c.surfaceElevated,
      borderColor: c.borderStrong,
    },
    sortText: {
      fontSize: 11,
      fontWeight: '500',
      color: c.textMuted,
    },
    sortTextActive: {
      color: c.textPrimary,
      fontWeight: '600',
    },
    skeletonHero: {
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
      marginBottom: 18,
    },
    heroCard: {
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
      marginBottom: 22,
    },
    heroImageWrap: {
      width: '100%',
      aspectRatio: 460 / 215,
      position: 'relative',
    },
    heroImage: {
      width: '100%',
      height: '100%',
      borderWidth: 0,
    },
    heroTopBadges: {
      position: 'absolute',
      top: 10,
      left: 10,
      right: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    heroTag: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: 'rgba(16, 17, 19, 0.8)',
    },
    heroTagText: {
      fontSize: 11,
      fontWeight: '600',
      color: '#F4F4F5',
    },
    heroDiscountBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: c.green,
    },
    heroDiscountText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#052E16',
      fontVariant: ['tabular-nums'],
    },
    heroFooter: {
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    heroTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: c.textPrimary,
    },
    heroMeta: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 3,
    },
    heroSalePrice: {
      fontSize: 16,
      fontWeight: '700',
      color: c.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 6,
    },
    sectionTitle: {
      fontSize: 11,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: c.textMuted,
    },
    sectionSub: {
      fontSize: 11,
      color: c.textSubtle,
    },
    dealRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.borderSubtle,
    },
    rowCover: {
      width: 104,
      height: 58,
    },
    rowInfo: {
      flex: 1,
      minWidth: 0,
    },
    rowTitle: {
      fontSize: 14,
      fontWeight: '500',
      color: c.textPrimary,
    },
    rowMeta: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    rowRatingLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 4,
    },
    ratingDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    rowRatingText: {
      fontSize: 11,
      color: c.textSecondary,
    },
    rowPriceCol: {
      alignItems: 'flex-end',
      minWidth: 74,
    },
    rowDiscount: {
      fontSize: 11,
      fontWeight: '700',
      color: c.green,
      fontVariant: ['tabular-nums'],
    },
    normalPriceStrike: {
      fontSize: 11,
      color: c.textSubtle,
      textDecorationLine: 'line-through',
      fontVariant: ['tabular-nums'],
    },
    rowSalePrice: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    footerLoader: {
      paddingVertical: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    footerText: {
      fontSize: 12,
      color: c.textMuted,
    },
    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      gap: 12,
    },
    emptyBox: {
      paddingVertical: 48,
      alignItems: 'center',
    },
    errorText: {
      fontSize: 13,
      color: c.textSecondary,
      textAlign: 'center',
    },
    retryBtn: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: c.actionPrimaryBg,
    },
    retryText: {
      fontSize: 13,
      fontWeight: '600',
      color: c.actionPrimaryText,
    },
  });
