import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Clock, Search, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameCover } from '@/components/GameCover';
import { Skeleton } from '@/components/Skeleton';
import { useApp } from '@/context/AppContext';
import { searchGames } from '@/services/api';
import { AppTheme } from '@/theme/colors';
import { SearchGameItem } from '@/types/game';

const SUGGESTIONS = ['Cyberpunk', 'Elden Ring', 'Witcher', 'Hades', 'Hollow Knight', 'Baldur'];

export default function SearchScreen() {
  const router = useRouter();
  const {
    formatPrice,
    colors,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
  } = useApp();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchGameItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchGames(trimmed);
        setResults(data);
        setHasSearched(true);
      } catch {
        setResults([]);
        setHasSearched(true);
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  const openGame = (item: SearchGameItem) => {
    Haptics.selectionAsync().catch(() => {});
    if (query.trim().length >= 2) {
      addRecentSearch(query.trim());
    }
    router.push({
      pathname: '/game/[id]',
      params: {
        id: item.gameID,
        title: item.external,
        steamAppID: item.steamAppID || '',
        thumb: item.thumb,
      },
    });
  };

  const applyTerm = (term: string) => {
    Haptics.selectionAsync().catch(() => {});
    setQuery(term);
    addRecentSearch(term);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Buscar</Text>
          <Text style={styles.subtitle}>Pesquise em Steam, GOG, Epic e lojas parceiras</Text>
        </View>

        <View style={styles.inputBox}>
          <Search size={17} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => {
              if (query.trim().length >= 2) addRecentSearch(query.trim());
            }}
            placeholder="Nome do jogo..."
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            returnKeyType="search"
            autoCorrect={false}
            selectionColor={colors.textPrimary}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <X size={16} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        {query.trim().length === 0 && (
          <View style={{ gap: 22 }}>
            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <View style={styles.block}>
                <View style={styles.blockHeader}>
                  <Text style={styles.blockLabel}>Buscas recentes</Text>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      clearRecentSearches();
                    }}
                    hitSlop={8}
                  >
                    <Text style={styles.clearText}>Limpar</Text>
                  </Pressable>
                </View>
                <View style={styles.recentCard}>
                  {recentSearches.map((term, idx) => (
                    <View
                      key={term}
                      style={[styles.recentRow, idx > 0 && styles.recentRowBorder]}
                    >
                      <Pressable
                        onPress={() => applyTerm(term)}
                        style={styles.recentLeft}
                      >
                        <Clock size={14} color={colors.textMuted} />
                        <Text style={styles.recentText} numberOfLines={1}>
                          {term}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          removeRecentSearch(term);
                        }}
                        hitSlop={8}
                        style={{ padding: 4 }}
                      >
                        <X size={14} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Quick Suggestions */}
            <View style={styles.block}>
              <Text style={styles.blockLabel}>Sugestões rápidas</Text>
              <View style={styles.suggestionsWrap}>
                {SUGGESTIONS.map((term) => (
                  <Pressable
                    key={term}
                    onPress={() => applyTerm(term)}
                    style={styles.suggestionChip}
                  >
                    <Text style={styles.suggestionText}>{term}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        )}

        {loading ? (
          <View>
            {Array.from({ length: 6 }).map((_, i) => (
              <View key={i} style={styles.resultRow}>
                <Skeleton width={96} height={54} borderRadius={8} />
                <View style={{ flex: 1, gap: 7 }}>
                  <Skeleton width="72%" height={14} />
                  <Skeleton width="40%" height={11} />
                </View>
                <Skeleton width={56} height={15} />
              </View>
            ))}
          </View>
        ) : hasSearched && results.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.emptyText}>Nenhum jogo encontrado para &ldquo;{query}&rdquo;.</Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.gameID}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => openGame(item)} style={styles.resultRow}>
                <GameCover
                  steamAppID={item.steamAppID}
                  thumb={item.thumb}
                  style={styles.cover}
                  borderRadius={8}
                />
                <View style={styles.infoCol}>
                  <Text style={styles.gameTitle} numberOfLines={2}>
                    {item.external}
                  </Text>
                  <Text style={styles.subLabel}>Menor oferta hoje</Text>
                </View>
                <View style={styles.priceCol}>
                  <Text style={styles.priceText}>{formatPrice(item.cheapest)}</Text>
                </View>
              </Pressable>
            )}
          />
        )}
      </View>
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
      marginBottom: 16,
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
    inputBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      height: 46,
      marginBottom: 18,
    },
    input: {
      flex: 1,
      fontSize: 14,
      color: c.textPrimary,
    },
    block: {
      gap: 10,
    },
    blockHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    blockLabel: {
      fontSize: 11,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: c.textMuted,
    },
    clearText: {
      fontSize: 12,
      fontWeight: '500',
      color: c.textSecondary,
    },
    recentCard: {
      backgroundColor: c.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      overflow: 'hidden',
    },
    recentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 13,
      paddingVertical: 11,
    },
    recentRowBorder: {
      borderTopWidth: 1,
      borderTopColor: c.borderSubtle,
    },
    recentLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingRight: 8,
    },
    recentText: {
      fontSize: 13,
      color: c.textPrimary,
      flex: 1,
    },
    suggestionsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    suggestionChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    suggestionText: {
      fontSize: 12,
      color: c.textSecondary,
      fontWeight: '500',
    },
    listContent: {
      paddingBottom: 28,
    },
    resultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.borderSubtle,
    },
    cover: {
      width: 96,
      height: 54,
    },
    infoCol: {
      flex: 1,
      minWidth: 0,
    },
    gameTitle: {
      fontSize: 14,
      fontWeight: '500',
      color: c.textPrimary,
    },
    subLabel: {
      fontSize: 11,
      color: c.textMuted,
      marginTop: 3,
    },
    priceCol: {
      alignItems: 'flex-end',
    },
    priceText: {
      fontSize: 14,
      fontWeight: '600',
      color: c.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    centerBox: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 80,
    },
    emptyText: {
      fontSize: 13,
      color: c.textMuted,
      textAlign: 'center',
    },
  });
