import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { RefreshCw, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameCover } from '@/components/GameCover';
import { TargetPriceModal } from '@/components/TargetPriceModal';
import { useApp } from '@/context/AppContext';
import { AppTheme } from '@/theme/colors';
import { WishlistItem } from '@/types/game';

export default function AlertsScreen() {
  const router = useRouter();
  const {
    wishlist,
    formatPrice,
    removeWishlist,
    upsertWishlist,
    refreshWishlistPrices,
    isCheckingWishlist,
    colors,
  } = useApp();

  const styles = useMemo(() => createStyles(colors), [colors]);

  const [editingItem, setEditingItem] = useState<WishlistItem | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const handleRefresh = async () => {
    Haptics.selectionAsync().catch(() => {});
    const { checked, hits } = await refreshWishlistPrices();
    if (checked === 0) return;
    setStatusBanner(
      hits > 0
        ? `${hits} jogo(s) atingiram o preço desejado.`
        : 'Preços atualizados. Nenhuma nova meta atingida.'
    );
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const handleRemove = (item: WishlistItem) => {
    Alert.alert('Remover alerta', `Parar de monitorar ${item.title}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          Haptics.selectionAsync().catch(() => {});
          removeWishlist(item.gameID);
        },
      },
    ]);
  };

  const openGame = (item: WishlistItem) => {
    Haptics.selectionAsync().catch(() => {});
    router.push({
      pathname: '/game/[id]',
      params: {
        id: item.gameID,
        title: item.title,
        steamAppID: item.steamAppID || '',
        thumb: item.thumb,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Alertas</Text>
            <Text style={styles.subtitle}>
              {wishlist.length === 1
                ? '1 jogo monitorado'
                : `${wishlist.length} jogos monitorados`}
            </Text>
          </View>
          {wishlist.length > 0 && (
            <Pressable
              onPress={handleRefresh}
              disabled={isCheckingWishlist}
              style={styles.refreshBtn}
            >
              {isCheckingWishlist ? (
                <ActivityIndicator size="small" color={colors.textPrimary} />
              ) : (
                <>
                  <RefreshCw size={14} color={colors.textPrimary} />
                  <Text style={styles.refreshText}>Atualizar</Text>
                </>
              )}
            </Pressable>
          )}
        </View>

        {statusBanner && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>{statusBanner}</Text>
          </View>
        )}

        {wishlist.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nenhum alerta configurado</Text>
            <Text style={styles.emptySub}>
              Abra qualquer jogo nas ofertas ou na busca e defina o valor que deseja pagar.
            </Text>
            <Pressable onPress={() => router.push('/(tabs)')} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Explorar ofertas</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={wishlist}
            keyExtractor={(item) => item.gameID}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isHit = item.currentUSD <= item.targetUSD;
              const diff = Math.max(0, item.currentUSD - item.targetUSD);

              return (
                <View style={[styles.card, isHit && styles.cardHit]}>
                  <Pressable onPress={() => openGame(item)} style={styles.cardTop}>
                    <GameCover
                      steamAppID={item.steamAppID}
                      thumb={item.thumb}
                      style={styles.cover}
                      borderRadius={8}
                    />
                    <View style={styles.infoCol}>
                      <Text style={styles.gameTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.priceLine}>
                        Hoje <Text style={styles.priceStrong}>{formatPrice(item.currentUSD)}</Text>
                        {'  ·  '}Meta{' '}
                        <Text style={styles.priceStrong}>{formatPrice(item.targetUSD)}</Text>
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleRemove(item)}
                      style={styles.removeBtn}
                      hitSlop={10}
                    >
                      <X size={16} color={colors.textMuted} />
                    </Pressable>
                  </Pressable>

                  <View style={styles.cardFooter}>
                    {isHit ? (
                      <View style={styles.hitStatus}>
                        <View style={styles.hitDot} />
                        <Text style={styles.hitText}>Atingiu sua meta</Text>
                      </View>
                    ) : (
                      <Text style={styles.waitText}>Falta cair {formatPrice(diff)}</Text>
                    )}

                    <Pressable onPress={() => setEditingItem(item)} hitSlop={8}>
                      <Text style={styles.adjustText}>Ajustar meta</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }}
          />
        )}
      </View>

      <TargetPriceModal
        visible={!!editingItem}
        title={editingItem?.title || ''}
        currentUSD={editingItem?.currentUSD || 0}
        lowUSD={0}
        initialTargetUSD={editingItem?.targetUSD}
        onClose={() => setEditingItem(null)}
        onSave={async (newTargetUSD) => {
          if (!editingItem) return;
          await upsertWishlist({
            gameID: editingItem.gameID,
            title: editingItem.title,
            steamAppID: editingItem.steamAppID,
            thumb: editingItem.thumb,
            currentUSD: editingItem.currentUSD,
            targetUSD: newTargetUSD,
            storeID: editingItem.storeID,
            dealID: editingItem.dealID,
          });
          setEditingItem(null);
        }}
      />
    </SafeAreaView>
  );
}

const createStyles = (c: AppTheme) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: c.bg,
    },
    container: {
      flex: 1,
      paddingHorizontal: 16,
    },
    header: {
      paddingTop: 8,
      marginBottom: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      fontSize: 22,
      fontWeight: '700',
      color: c.textPrimary,
      letterSpacing: -0.4,
    },
    subtitle: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 2,
    },
    refreshBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    refreshText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textPrimary,
    },
    banner: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: c.surfaceElevated,
      borderWidth: 1,
      borderColor: c.borderStrong,
      marginBottom: 14,
    },
    bannerText: {
      fontSize: 12,
      color: c.textPrimary,
    },
    emptyCard: {
      marginTop: 12,
      padding: 24,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
    },
    emptyTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: c.textPrimary,
    },
    emptySub: {
      fontSize: 13,
      color: c.textMuted,
      textAlign: 'center',
      marginTop: 6,
      lineHeight: 19,
    },
    emptyBtn: {
      marginTop: 16,
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 12,
      backgroundColor: c.actionPrimaryBg,
    },
    emptyBtnText: {
      fontSize: 13,
      fontWeight: '600',
      color: c.actionPrimaryText,
    },
    listContent: {
      gap: 12,
      paddingBottom: 28,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 14,
      gap: 12,
    },
    cardHit: {
      borderColor: c.greenBorder,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    cover: {
      width: 84,
      height: 48,
    },
    infoCol: {
      flex: 1,
      minWidth: 0,
    },
    gameTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
    },
    priceLine: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 3,
      fontVariant: ['tabular-nums'],
    },
    priceStrong: {
      color: c.textPrimary,
      fontWeight: '600',
    },
    removeBtn: {
      padding: 4,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: c.borderSubtle,
    },
    hitStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    hitDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.green,
    },
    hitText: {
      fontSize: 12,
      fontWeight: '600',
      color: c.green,
    },
    waitText: {
      fontSize: 12,
      color: c.textMuted,
      fontVariant: ['tabular-nums'],
    },
    adjustText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textSecondary,
    },
  });
