import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Bell, ChevronLeft, Cpu, ExternalLink, Share2 } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameCover } from '@/components/GameCover';
import { getMetacriticColor, MetacriticIcon, SteamIcon } from '@/components/PlatformIcons';
import { Skeleton } from '@/components/Skeleton';
import { TargetPriceModal } from '@/components/TargetPriceModal';
import { useApp } from '@/context/AppContext';
import {
  fetchGameDetail,
  fetchSteamAppDetails,
  fetchSteamReviewSummary,
  formatMonthYear,
  formatReviewCount,
  getDealRedirectUrl,
  SteamReviewSummary,
  translateSteamRating,
} from '@/services/api';
import { AppTheme } from '@/theme/colors';
import { GameDetailData, ParsedRequirements, SteamAppDetails } from '@/types/game';
import { evaluatePcCompatibility } from '@/utils/pcCompatibility';

export default function GameDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id: string;
    title?: string;
    steamAppID?: string;
    thumb?: string;
    metacritic?: string;
    steamPercent?: string;
    steamCount?: string;
    steamText?: string;
  }>();

  const { formatPrice, getStoreName, wishlist, upsertWishlist, colors, pcProfile } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [detail, setDetail] = useState<GameDetailData | null>(null);
  const [steamInfo, setSteamInfo] = useState<SteamAppDetails | null>(null);
  const [steamReviews, setSteamReviews] = useState<SteamReviewSummary | null>(() => {
    const pct = parseInt(params.steamPercent || '0', 10);
    const cnt = parseInt(params.steamCount || '0', 10);
    if (pct > 0) {
      return {
        percent: pct,
        totalReviews: cnt,
        label: translateSteamRating(params.steamText || ''),
      };
    }
    return null;
  });

  const [loading, setLoading] = useState(true);
  const [reqTab, setReqTab] = useState<'min' | 'rec'>('min');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!params.id) return;
      setLoading(true);
      try {
        const gameData = await fetchGameDetail(params.id);
        if (!active) return;
        setDetail(gameData);

        const appId = gameData.steamAppID || params.steamAppID || null;
        if (appId) {
          const [steamData, reviewData] = await Promise.all([
            fetchSteamAppDetails(appId),
            steamReviews ? Promise.resolve(steamReviews) : fetchSteamReviewSummary(appId),
          ]);
          if (!active) return;
          if (steamData) setSteamInfo(steamData);
          if (reviewData) setSteamReviews(reviewData);
        }
      } catch {
        // Keep partial params info if request fails
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.id]);

  const title = detail?.title || params.title || 'Detalhes do jogo';
  const steamAppID = detail?.steamAppID || params.steamAppID || null;
  const thumb = detail?.thumb || params.thumb || '';

  const bestOffer = detail?.deals[0];
  const currentUSD = bestOffer?.price ?? 0;
  const normalUSD = bestOffer?.retailPrice ?? currentUSD;
  const savingsPct = bestOffer ? Math.round(bestOffer.savings) : 0;
  const lowUSD = detail?.cheapestPriceEver?.price ?? 0;
  const lowDate = formatMonthYear(detail?.cheapestPriceEver?.date ?? 0);

  const metacriticScore =
    steamInfo?.metacriticScore ?? (parseInt(params.metacritic || '0', 10) || 0);

  const savedWishlist = wishlist.find((w) => w.gameID === params.id);

  const isHistLow = lowUSD > 0 && currentUSD > 0 && currentUSD <= lowUSD + 0.05;
  const diffFromLowPct = lowUSD > 0 ? ((currentUSD - lowUSD) / lowUSD) * 100 : 0;

  let verdictTag = 'Em oferta';
  let verdictSummary = 'Compare as lojas abaixo ou crie um alerta de preço.';
  let verdictColor: string = colors.textSecondary;

  if (lowUSD > 0 && currentUSD > 0) {
    if (isHistLow) {
      verdictTag = 'Menor preço registrado';
      verdictSummary = `Igualou o menor valor já visto (${formatPrice(lowUSD)}). Excelente momento para comprar.`;
      verdictColor = colors.green;
    } else if (diffFromLowPct <= 22) {
      verdictTag = 'Perto do mínimo';
      verdictSummary = `Já esteve ${formatPrice(lowUSD)}${lowDate ? ` em ${lowDate}` : ''}. Diferença pequena em relação ao mínimo.`;
      verdictColor = colors.amber;
    } else {
      verdictTag = 'Já esteve mais barato';
      verdictSummary = `Menor valor foi ${formatPrice(lowUSD)}${lowDate ? ` em ${lowDate}` : ''}. Vale criar um alerta e aguardar.`;
      verdictColor = colors.textSecondary;
    }
  }

  const priceRange = Math.max(0.01, normalUSD - lowUSD);
  const markerPct =
    lowUSD > 0 && normalUSD > lowUSD
      ? Math.min(100, Math.max(0, Math.round(((currentUSD - lowUSD) / priceRange) * 100)))
      : 0;

  const activeReqs: ParsedRequirements | null =
    reqTab === 'min'
      ? steamInfo?.minRequirements ?? steamInfo?.recRequirements ?? null
      : steamInfo?.recRequirements ?? steamInfo?.minRequirements ?? null;

  const hasStructuredReqs = Boolean(
    activeReqs &&
      (activeReqs.os || activeReqs.cpu || activeReqs.ram || activeReqs.gpu || activeReqs.storage)
  );

  const hasAnyReqs = Boolean(steamInfo?.minRequirements || steamInfo?.recRequirements);

  const pcCheck = useMemo(() => {
    if (!pcProfile.enabled || !hasAnyReqs) return null;
    return evaluatePcCompatibility(
      pcProfile,
      steamInfo?.minRequirements ?? null,
      steamInfo?.recRequirements ?? null
    );
  }, [pcProfile, hasAnyReqs, steamInfo]);

  const pcCheckColor =
    pcCheck?.level === 'recommended'
      ? colors.green
      : pcCheck?.level === 'minimum'
        ? colors.amber
        : pcCheck?.level === 'below'
          ? colors.red
          : colors.textSecondary;

  const openDealUrl = async (dealID: string, storeID: string) => {
    Haptics.selectionAsync().catch(() => {});
    const url = getDealRedirectUrl(dealID, { storeID, steamAppID, title });
    await WebBrowser.openBrowserAsync(url);
  };

  const handleShare = async () => {
    Haptics.selectionAsync().catch(() => {});
    const storeName = bestOffer ? getStoreName(bestOffer.storeID) : 'PC';
    const url = bestOffer
      ? getDealRedirectUrl(bestOffer.dealID, {
          storeID: bestOffer.storeID,
          steamAppID,
          title,
        })
      : steamAppID
        ? `https://store.steampowered.com/app/${steamAppID}/`
        : '';

    const discountText = savingsPct > 0 ? ` (${savingsPct}% OFF)` : '';
    const histText = isHistLow ? ' — Menor preço histórico!' : '';
    const priceText = currentUSD > 0 ? ` por ${formatPrice(currentUSD)}` : '';

    const message = `${title} está em oferta na ${storeName}${priceText}${discountText}${histText}${url ? `\n${url}` : ''}`;

    try {
      await Share.share({ message, title });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
          <ChevronLeft size={20} color={colors.textPrimary} />
          <Text style={styles.backText}>Voltar</Text>
        </Pressable>

        <View style={styles.topRightActions}>
          <Pressable onPress={handleShare} style={styles.iconBtn} hitSlop={6}>
            <Share2 size={16} color={colors.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setModalOpen(true);
            }}
            style={[styles.monitorPill, savedWishlist && styles.monitorPillActive]}
          >
            <Bell size={13} color={savedWishlist ? colors.green : colors.textPrimary} />
            <Text style={[styles.monitorText, savedWishlist && { color: colors.green }]}>
              {savedWishlist ? 'Monitorando' : 'Monitorar'}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <GameCover
          steamAppID={steamAppID}
          thumb={thumb}
          style={styles.heroCover}
          borderRadius={14}
        />

        <View style={styles.titleBlock}>
          {(steamInfo?.developers?.[0] || steamInfo?.releaseDate) && (
            <View style={styles.metaRow}>
              <Text style={styles.studioText} numberOfLines={1}>
                {steamInfo?.developers?.[0] || ''}
              </Text>
              {steamInfo?.releaseDate ? (
                <Text style={styles.releaseText}>{steamInfo.releaseDate}</Text>
              ) : null}
            </View>
          )}
          <Text style={styles.gameTitle}>{title}</Text>

          {steamInfo?.genres && steamInfo.genres.length > 0 && (
            <View style={styles.genresRow}>
              {steamInfo.genres.slice(0, 4).map((genre) => (
                <View key={genre} style={styles.genreChip}>
                  <Text style={styles.genreText}>{genre}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {(metacriticScore > 0 || (steamReviews && steamReviews.percent > 0)) && (
          <View style={styles.ratingsGrid}>
            {metacriticScore > 0 && (
              <View style={styles.ratingCard}>
                <View style={styles.ratingCardHeader}>
                  <MetacriticIcon size={22} />
                  <Text style={styles.ratingCardBrand}>Metacritic</Text>
                </View>
                <View style={styles.metacriticBody}>
                  <View
                    style={[
                      styles.metacriticBadge,
                      { backgroundColor: getMetacriticColor(metacriticScore) },
                    ]}
                  >
                    <Text style={styles.metacriticScoreText}>{metacriticScore}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ratingPrimaryLabel}>Nota da crítica</Text>
                    <Text style={styles.ratingSubLabel}>de 100 pontos</Text>
                  </View>
                </View>
              </View>
            )}

            {steamReviews && steamReviews.percent > 0 && (
              <View style={styles.ratingCard}>
                <View style={styles.ratingCardHeader}>
                  <SteamIcon size={22} />
                  <Text style={styles.ratingCardBrand}>Steam</Text>
                </View>
                <View style={styles.steamBody}>
                  <View style={styles.steamTopLine}>
                    <Text style={styles.steamPercent}>{steamReviews.percent}%</Text>
                    <Text style={styles.steamLabel} numberOfLines={1}>
                      {steamReviews.label}
                    </Text>
                  </View>
                  <Text style={styles.ratingSubLabel}>
                    {formatReviewCount(steamReviews.totalReviews)}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {loading && !detail ? (
          <View style={{ gap: 14 }}>
            <View style={styles.card}>
              <Skeleton width="52%" height={15} />
              <Skeleton width="90%" height={12} />
              <Skeleton width="100%" height={8} borderRadius={99} />
              <View style={styles.priceGrid}>
                <Skeleton width={70} height={28} />
                <Skeleton width={70} height={28} />
                <Skeleton width={70} height={28} />
              </View>
            </View>
            <View style={styles.card}>
              <Skeleton width="35%" height={12} />
              <Skeleton width="100%" height={34} />
              <Skeleton width="100%" height={34} />
            </View>
          </View>
        ) : (
          <>
            {detail && bestOffer && (
              <View style={styles.card}>
                <View style={styles.cardRowBetween}>
                  <View style={styles.verdictTitleRow}>
                    <View style={[styles.dot, { backgroundColor: verdictColor }]} />
                    <Text style={[styles.verdictTitle, { color: verdictColor }]}>
                      {verdictTag}
                    </Text>
                  </View>
                  {savingsPct > 0 && (
                    <Text style={styles.discountLabel}>-{savingsPct}%</Text>
                  )}
                </View>

                <Text style={styles.verdictSummary}>{verdictSummary}</Text>

                {lowUSD > 0 && normalUSD > lowUSD && (
                  <View style={styles.scaleContainer}>
                    <View style={styles.scaleTrack}>
                      <View
                        style={[
                          styles.scaleFill,
                          { width: `${Math.max(6, markerPct)}%` },
                        ]}
                      />
                      <View
                        style={[
                          styles.scaleThumb,
                          { left: `${markerPct}%` },
                        ]}
                      />
                    </View>
                  </View>
                )}

                <View style={styles.priceGrid}>
                  <View>
                    <Text style={styles.priceGridLabel}>
                      Mínimo{lowDate ? ` (${lowDate})` : ''}
                    </Text>
                    <Text style={[styles.priceGridVal, { color: colors.green }]}>
                      {lowUSD > 0 ? formatPrice(lowUSD) : '--'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.priceGridLabel}>Hoje</Text>
                    <Text style={styles.priceGridVal}>{formatPrice(currentUSD)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.priceGridLabel}>Normal</Text>
                    <Text style={[styles.priceGridVal, { color: colors.textSecondary }]}>
                      {formatPrice(normalUSD)}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {detail && detail.deals.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Onde comprar</Text>
                <View style={styles.storeListCard}>
                  {detail.deals.slice(0, 6).map((offer, idx) => (
                    <View
                      key={offer.dealID}
                      style={[styles.storeRow, idx > 0 && styles.storeRowBorder]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.storeName}>{getStoreName(offer.storeID)}</Text>
                        {idx === 0 && (
                          <Text style={styles.bestStoreNote}>Melhor oferta</Text>
                        )}
                      </View>
                      <View style={styles.storeRight}>
                        <Text style={styles.storePrice}>{formatPrice(offer.price)}</Text>
                        <Pressable
                          onPress={() => openDealUrl(offer.dealID, offer.storeID)}
                          style={styles.openStoreBtn}
                        >
                          <Text style={styles.openStoreText}>Abrir</Text>
                          <ExternalLink size={12} color={colors.textPrimary} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {steamInfo?.shortDescription ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Sobre o jogo</Text>
                <View style={styles.card}>
                  <Text style={styles.descriptionText}>{steamInfo.shortDescription}</Text>
                </View>
              </View>
            ) : null}

            {/* "Roda no meu PC?" Compatibility Card */}
            {hasAnyReqs && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Roda no meu PC?</Text>
                {pcCheck ? (
                  <View style={styles.card}>
                    <View style={styles.cardRowBetween}>
                      <View style={styles.verdictTitleRow}>
                        <Cpu size={15} color={pcCheckColor} />
                        <Text style={[styles.verdictTitle, { color: pcCheckColor }]}>
                          {pcCheck.title}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => router.push('/(tabs)/settings')}
                        hitSlop={8}
                      >
                        <Text style={styles.pcEditLink}>Alterar PC</Text>
                      </Pressable>
                    </View>
                    <Text style={styles.verdictSummary}>{pcCheck.details}</Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      router.push('/(tabs)/settings');
                    }}
                    style={styles.pcPromptCard}
                  >
                    <Cpu size={18} color={colors.textSecondary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pcPromptTitle}>Configure seu PC</Text>
                      <Text style={styles.pcPromptSub}>
                        Informe sua RAM e placa de vídeo em Ajustes para verificar se este jogo roda bem.
                      </Text>
                    </View>
                    <Text style={styles.pcEditLink}>Configurar</Text>
                  </Pressable>
                )}
              </View>
            )}

            {hasAnyReqs && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Requisitos de sistema (PC)</Text>
                <View style={styles.card}>
                  <View style={styles.segmented}>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setReqTab('min');
                      }}
                      style={[styles.segBtn, reqTab === 'min' && styles.segBtnActive]}
                    >
                      <Text style={[styles.segText, reqTab === 'min' && styles.segTextActive]}>
                        Mínimos
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setReqTab('rec');
                      }}
                      style={[styles.segBtn, reqTab === 'rec' && styles.segBtnActive]}
                    >
                      <Text style={[styles.segText, reqTab === 'rec' && styles.segTextActive]}>
                        Recomendados
                      </Text>
                    </Pressable>
                  </View>

                  {hasStructuredReqs && activeReqs ? (
                    <View style={styles.specList}>
                      {activeReqs.os ? <SpecRow label="Sistema" value={activeReqs.os} styles={styles} /> : null}
                      {activeReqs.cpu ? <SpecRow label="Processador" value={activeReqs.cpu} styles={styles} /> : null}
                      {activeReqs.ram ? <SpecRow label="Memória RAM" value={activeReqs.ram} styles={styles} /> : null}
                      {activeReqs.gpu ? <SpecRow label="Placa de vídeo" value={activeReqs.gpu} styles={styles} /> : null}
                      {activeReqs.storage ? (
                        <SpecRow label="Armazenamento" value={activeReqs.storage} last styles={styles} />
                      ) : null}
                    </View>
                  ) : activeReqs ? (
                    <View style={{ gap: 6 }}>
                      {activeReqs.rawLines.slice(0, 6).map((line, i) => (
                        <Text key={i} style={styles.rawSpecLine}>
                          {line}
                        </Text>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            )}

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setModalOpen(true);
              }}
              style={styles.ctaBtn}
            >
              <Text style={styles.ctaText}>
                {savedWishlist
                  ? `Editar alerta (meta: ${formatPrice(savedWishlist.targetUSD)})`
                  : 'Avisar quando baixar de preço'}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      <TargetPriceModal
        visible={modalOpen}
        title={title}
        currentUSD={currentUSD}
        lowUSD={lowUSD}
        initialTargetUSD={savedWishlist?.targetUSD}
        onClose={() => setModalOpen(false)}
        onSave={async (targetUSD) => {
          await upsertWishlist({
            gameID: params.id,
            title,
            steamAppID,
            thumb,
            currentUSD,
            targetUSD,
            storeID: bestOffer?.storeID,
            dealID: bestOffer?.dealID,
          });
          setModalOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

function SpecRow({
  label,
  value,
  last,
  styles,
}: {
  label: string;
  value: string;
  last?: boolean;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={[styles.specRow, !last && styles.specRowBorder]}>
      <Text style={styles.specLabel}>{label}</Text>
      <Text style={styles.specValue}>{value}</Text>
    </View>
  );
}

const createStyles = (c: AppTheme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: c.bg,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.borderSubtle,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    backText: {
      fontSize: 14,
      fontWeight: '500',
      color: c.textPrimary,
    },
    topRightActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    monitorPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      height: 34,
      borderRadius: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    monitorPillActive: {
      backgroundColor: c.greenMuted,
      borderColor: c.greenBorder,
    },
    monitorText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textPrimary,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 40,
      gap: 18,
    },
    heroCover: {
      width: '100%',
      aspectRatio: 460 / 215,
    },
    titleBlock: {
      gap: 6,
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    studioText: {
      fontSize: 12,
      color: c.textMuted,
      flex: 1,
      paddingRight: 8,
    },
    releaseText: {
      fontSize: 12,
      color: c.textMuted,
    },
    gameTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      letterSpacing: -0.3,
    },
    genresRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 4,
    },
    genreChip: {
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    genreText: {
      fontSize: 11,
      color: c.textSecondary,
    },
    ratingsGrid: {
      flexDirection: 'row',
      gap: 10,
    },
    ratingCard: {
      flex: 1,
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      justifyContent: 'space-between',
      gap: 12,
    },
    ratingCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    ratingCardBrand: {
      fontSize: 13,
      fontWeight: '600',
      color: c.textPrimary,
    },
    metacriticBody: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    metacriticBadge: {
      width: 44,
      height: 44,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    metacriticScoreText: {
      fontSize: 19,
      fontWeight: '800',
      color: '#0B0E14',
      fontVariant: ['tabular-nums'],
    },
    ratingPrimaryLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textPrimary,
    },
    ratingSubLabel: {
      fontSize: 11,
      color: c.textMuted,
      marginTop: 2,
    },
    steamBody: {
      gap: 3,
    },
    steamTopLine: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 6,
    },
    steamPercent: {
      fontSize: 22,
      fontWeight: '700',
      color: c.steamBlue,
      fontVariant: ['tabular-nums'],
    },
    steamLabel: {
      fontSize: 11,
      fontWeight: '500',
      color: c.textPrimary,
      flex: 1,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
      gap: 12,
    },
    cardRowBetween: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    verdictTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    verdictTitle: {
      fontSize: 14,
      fontWeight: '600',
    },
    discountLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: c.green,
      fontVariant: ['tabular-nums'],
    },
    verdictSummary: {
      fontSize: 12,
      color: c.textSecondary,
      lineHeight: 18,
    },
    pcPromptCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
    },
    pcPromptTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: c.textPrimary,
    },
    pcPromptSub: {
      fontSize: 11,
      color: c.textMuted,
      marginTop: 2,
      lineHeight: 16,
    },
    pcEditLink: {
      fontSize: 12,
      fontWeight: '600',
      color: c.textPrimary,
    },
    scaleContainer: {
      paddingVertical: 6,
    },
    scaleTrack: {
      height: 6,
      borderRadius: 99,
      backgroundColor: c.surfaceElevated,
      position: 'relative',
      justifyContent: 'center',
    },
    scaleFill: {
      height: 6,
      borderRadius: 99,
      backgroundColor: c.greenMuted,
    },
    scaleThumb: {
      position: 'absolute',
      width: 14,
      height: 14,
      borderRadius: 7,
      marginLeft: -7,
      backgroundColor: c.textPrimary,
      borderWidth: 2,
      borderColor: c.surface,
    },
    priceGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingTop: 4,
    },
    priceGridLabel: {
      fontSize: 11,
      color: c.textMuted,
    },
    priceGridVal: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
      marginTop: 2,
      fontVariant: ['tabular-nums'],
    },
    section: {
      gap: 8,
    },
    sectionTitle: {
      fontSize: 11,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: c.textMuted,
    },
    storeListCard: {
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    storeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    storeRowBorder: {
      borderTopWidth: 1,
      borderTopColor: c.borderSubtle,
    },
    storeName: {
      fontSize: 14,
      fontWeight: '500',
      color: c.textPrimary,
    },
    bestStoreNote: {
      fontSize: 11,
      color: c.green,
      marginTop: 2,
    },
    storeRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    storePrice: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    openStoreBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 8,
      backgroundColor: c.surfaceElevated,
    },
    openStoreText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textPrimary,
    },
    descriptionText: {
      fontSize: 13,
      color: c.textSecondary,
      lineHeight: 20,
    },
    segmented: {
      flexDirection: 'row',
      backgroundColor: c.bg,
      borderRadius: 10,
      padding: 3,
      borderWidth: 1,
      borderColor: c.borderSubtle,
    },
    segBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: 'center',
    },
    segBtnActive: {
      backgroundColor: c.surfaceElevated,
    },
    segText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textMuted,
    },
    segTextActive: {
      color: c.textPrimary,
      fontWeight: '600',
    },
    specList: {
      marginTop: 2,
    },
    specRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 14,
      paddingVertical: 9,
    },
    specRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: c.borderSubtle,
    },
    specLabel: {
      fontSize: 12,
      color: c.textMuted,
      width: 105,
    },
    specValue: {
      fontSize: 12,
      color: c.textPrimary,
      flex: 1,
      textAlign: 'right',
      lineHeight: 17,
    },
    rawSpecLine: {
      fontSize: 12,
      color: c.textSecondary,
      lineHeight: 18,
    },
    ctaBtn: {
      height: 48,
      borderRadius: 12,
      backgroundColor: c.actionPrimaryBg,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    ctaText: {
      fontSize: 14,
      fontWeight: '600',
      color: c.actionPrimaryText,
    },
  });
